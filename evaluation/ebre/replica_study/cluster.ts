// Disposable test only. Executed from the isolated backend workspace by cluster.py.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import mongoose, { Types } from "mongoose";
import { withProductTurn } from "../src/services/product-writer";

const { EBRE_PORTS, EBRE_SET, MONGO_DB_NAME, EBRE_STUDY_MODE } = process.env;
const block = Number(process.env.EBRE_BLOCK);
assert(process.env.NODE_ENV==="test" && EBRE_PORTS && /^\d+(,\d+,\d+)?$/.test(EBRE_PORTS));
assert(MONGO_DB_NAME && /^s5_[a-f0-9]{16}$/.test(MONGO_DB_NAME));
assert(EBRE_SET && /^s5[a-f0-9]{10}$/.test(EBRE_SET));
const hosts = EBRE_PORTS.split(",").map(p=>"127.0.0.1:"+p);
const nodes = hosts.length;
const direct = hosts.map(host=>new mongoose.mongo.MongoClient("mongodb://"+host+"/?directConnection=true",
  {serverSelectionTimeoutMS:3000,readPreference:"secondaryPreferred"}));
const log = (r:object)=>console.log(JSON.stringify(r));
async function until<T>(probe:()=>Promise<T>, timeout=60000) {
  const start=Date.now();
  while (Date.now()-start<timeout) {
    const result=await probe();
    if (result) return result;
    await Bun.sleep(150);
  }
  throw Error("Condition timeout");
}
await Promise.all(direct.map(c=>c.connect()));
const cmd=(i:number,command:object)=>direct[i].db("admin").command(command);
await cmd(0,{replSetInitiate:{_id:EBRE_SET,members:hosts.map((host,_id)=>({host,_id}))}});
const primary=()=>until(async()=>{
  const status=await Promise.all(direct.map((_,i)=>cmd(i,{hello:1})));
  const first=status.findIndex(r=>r.isWritablePrimary);
  return first>=0 && status.every((r,i)=>r.setName===EBRE_SET &&
    (i===first || (r.secondary && r.primary===hosts[first]))) ? {index:first} : null;
});
const initial=await primary();
const uri="mongodb://"+hosts.join(",")+"/?replicaSet="+EBRE_SET;
process.env.MONGO_URI=uri;
const app=(await import("../src/index")).default;
const server=Bun.serve({hostname:"127.0.0.1",port:0,fetch:app.fetch});
const { Cart } = await import("../src/models/cart");
const { CartReceipt } = await import("../src/models/cart-receipt");
const { PendingAgentAction } = await import("../src/models/pending-agent-action");
const { User } = await import("../src/models/user");
const { Session } = await import("../src/models/session");
const { Product } = await import("../src/models/product");
const { AuditLog } = await import("../src/models/audit-log");
const { hashText, SESSION_COOKIE_NAME } = await import("../src/services/auth-service");
const products=Array.from({length:8},()=>new Types.ObjectId());
let callbacks=0, transactions=0;
let boundary:"before"|"after"|undefined;
let switches=0;
async function elect(phase:string) {
  boundary=undefined;
  const old=(await primary()).index;
  const start=performance.now();
  const response=await cmd(old,{replSetStepDown:20,force:true});
  assert.equal(response.ok,1);
  const elected=await until(async()=>{
    const p=await primary();
    return p.index===old ? null : p;
  });
  switches++;
  log({phase,old,next:elected.index,election_ms:performance.now()-start});
}
// Count calls into the driver transaction body. Never replace a decision or write.
const original=mongoose.connection.transaction.bind(mongoose.connection);
mongoose.connection.transaction=(async (fn:any,options:any)=>{
  transactions++;
  const value=await original(async session=>{
    callbacks++;
    const result=await fn(session);
    if (boundary==="before" && result===false) await elect("before");
    return result;
  },options);
  if (boundary==="after" && value===false) await elect("after");
  return value;
}) as typeof mongoose.connection.transaction;

async function fixture(product=0) {
  const token=randomBytes(24).toString("hex");
  const email=token.slice(0,16)+"@example.invalid";
  const userId=String((await User.create({name:"Fixture",email,emailNormalized:email,passwordHash:"disabled"}))._id);
  const login=await Session.create({userId,sessionTokenHash:hashText(token),expiresAt:new Date(Date.now()+600000)});
  async function post(path:string,body:object) {
    const response=await fetch(new URL("/api/agent-actions/"+path,server.url),{method:"POST",
      headers:{Cookie:SESSION_COOKIE_NAME+"="+token,"Content-Type":"application/json",Origin:"http://localhost:3000"},
      body:JSON.stringify(body)});
    return {code:response.status,data:await response.json()};
  }
  const staged=await post("pending",{actionType:"cart_add_item",productSlug:"item-"+product,quantity:1});
  assert.equal(staged.code,200,staged.data.message);
  const id=String(staged.data.pendingAction.id);
  return {id,userId,login,product,approve:()=>post(id+"/approve",{})};
}
type Job=Awaited<ReturnType<typeof fixture>>;
async function check(jobs:Job[]) {
  const userId={$in:jobs.map(j=>j.userId)};
  const carts=await Cart.find({userId}).lean();
  const receipts=await CartReceipt.find({userId}).lean();
  assert.equal(carts.length,jobs.length);
  assert.equal(receipts.length,jobs.length);
  assert.equal(await PendingAgentAction.countDocuments({userId,status:"executed"}),jobs.length);
  assert.equal(await AuditLog.countDocuments({userId,eventType:"CART_ADD_EXECUTED"}),jobs.length);
  for (const j of jobs) {
    const cart=carts.find(c=>c.userId===j.userId)!;
    const receipt=receipts.find(r=>String(r._id)===j.id)!;
    assert.equal(receipt.userId,j.userId);
    assert.equal(receipt.cartId,String(cart._id));
    assert.equal(receipt.quantity,1);
    assert.equal(receipt.unitPrice,12);
    assert.equal(cart.items.length,1);
    assert.equal(cart.items[0].quantity,1);
    assert.equal(cart.items[0].unitPriceSnapshot,12);
    assert.equal(String(cart.items[0].productId),String(products[j.product]));
  }
}
async function burst(layout:string, queued:boolean) {
  process.env.CART_RELEASE_SCHEDULING=queued?"on":"off";
  const n=layout==="warm"?1:8;
  const width=layout==="serial"?1:n;
  const jobs=await Promise.all(Array.from({length:n},(_,i)=>fixture(layout==="spread"?i:0)));
  const conflicts=async()=>Number((await cmd(initial.index,{serverStatus:1})).metrics.operation.writeConflicts);
  const prior=await conflicts();
  callbacks=transactions=0;
  const times:number[]=[];
  const cpu0=process.cpuUsage();
  const t=performance.now();
  for(let offset=0;offset<n;offset+=width) {
    times.push(...await Promise.all(jobs.slice(offset,offset+width).map(async j=>{
      const t0=performance.now();
      const {code,data}=await j.approve();
      const ms=performance.now()-t0;
      assert.equal(code,200,data.message);
      assert.equal(data.currentEffect,"verified");
      assert.equal(data.receiptId,j.id);
      assert.equal(data.replay,false);
      return ms;
    })));
  }
  const wall=performance.now()-t;
  const cpu=process.cpuUsage(cpu0);
  const delta=(await conflicts())-prior;
  assert.equal(transactions,2*n);
  assert(Number.isFinite(delta));
  await check(jobs);
  log({layout,queued,n,width,wall,times,cpu_us:cpu.user+cpu.system,callbacks,transactions,
    conflicts:delta,verified:jobs.length});
}

async function faults() {
  assert.equal(nodes,3);
  const members=direct.map(c=>c.db(MONGO_DB_NAME,{readConcern:new mongoose.mongo.ReadConcern("majority")}));
  for(const point of ["before","after"] as const) {
    const job=await fixture();
    boundary=point;
    callbacks=transactions=0;
    const first=await job.approve();
    assert.equal(boundary,undefined);
    assert([200,503].includes(first.code));
    if(first.code===200) assert.equal(first.data.currentEffect,"verified");
    const second=await job.approve();
    assert.equal(second.code,200,second.data.message);
    assert.equal(second.data.currentEffect,"verified");
    if(point==="after" || first.code===200) assert.equal(second.data.replay,true);
    await check([job]);
    const copies=await until(async()=>{
      const snapshots=await Promise.all(members.map(async db=>{
        const r=await db.collection(CartReceipt.collection.name).findOne({_id:new Types.ObjectId(job.id)});
        const c=await db.collection(Cart.collection.name).findOne({userId:job.userId});
        return r && c && r.cartId===String(c._id) && c.items.length===1 && c.items[0].quantity===1 ? r.seal : null;
      }));
      return snapshots.every(Boolean) && new Set(snapshots).size===1 ? snapshots.length : 0;
    });
    log({fault:point,first:first.code,second:second.code,replay:second.data.replay,copies,callbacks,transactions});
  }
  assert.equal(switches,2);
  for (const event of ["catalog","revoked"]) {
    const job=await fixture();
    let open!:()=>void;
    const hold=new Promise<void>(resolve=>{open=resolve;});
    const blocker=withProductTurn(String(products[0]),()=>hold);
    // Wait for this user's scheduling query to finish before changing its inputs.
    const exec=mongoose.Query.prototype.exec;
    let observed=false;
    mongoose.Query.prototype.exec=(async function(this:any,...args:any[]){
      const value=await (exec as any).apply(this,args);
      if (this.model===PendingAgentAction && this.getQuery().userId===job.userId && value?.payload) observed=true;
      return value;
    }) as typeof exec;
    callbacks=transactions=0;
    const pending=job.approve();
    try {
      await until(async()=>observed,6000);
      assert.equal(transactions,0);
      if(event==="catalog") await Product.updateOne({_id:products[0]},{$inc:{sellingPrice:1}});
      else await Session.updateOne({_id:job.login._id},{$set:{revokedAt:new Date()}});
    } finally {
      mongoose.Query.prototype.exec=exec;
      open();
      await blocker;
    }
    const result=await pending;
    assert.equal(result.code,event==="catalog"?409:403,result.data.message);
    assert.equal(await Cart.countDocuments({userId:job.userId}),0);
    assert.equal(await CartReceipt.countDocuments({userId:job.userId}),0);
    assert.equal((await PendingAgentAction.findById(job.id))?.status,"pending");
    log({waiting:event,status:result.code,changes:0});
  }
}
try {
  const health=await fetch(new URL("/healthz",server.url));
  assert.equal(health.status,200);
  assert.equal(mongoose.connection.name,MONGO_DB_NAME);
  await Promise.all(Object.values(mongoose.models).map(m=>m.init()));
  await Product.collection.insertMany(products.map((_id,i)=>({_id,name:"Fixture",slug:"item-"+i,
    stock:1000,sellingPrice:12,status:true,updatedAt:new Date()})));
  log({nodes,block,mode:EBRE_STUDY_MODE,version:(await cmd(0,{buildInfo:1})).version,primary:initial.index});
  if(EBRE_STUDY_MODE==="fault") await faults();
  else {
    const order=[["serial","hot","spread"],["spread","hot","serial"],
      ["hot","serial","spread"],["spread","serial","hot"]][block];
    const arms=block%2?[true,false]:[false,true];
    for(const layout of ["warm",...order]) for(const queued of arms) await burst(layout,queued);
    assert.equal((await primary()).index,initial.index);
  }
  log({complete:true});
} finally {
  server.stop(true);
  await mongoose.disconnect();
  await Promise.all(direct.map(c=>c.close()));
}
