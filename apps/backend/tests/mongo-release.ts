// Run only through evaluation/ebre/mongo_extension/local.py in an isolated app copy.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import mongoose, { Types } from "mongoose";

const { EBRE_PORT: port, EBRE_MODE: mode, MONGO_DB_NAME: database } = process.env;
assert(process.env.NODE_ENV === "test" && port && /^\d+$/.test(port));
assert(database && /^ebre_[a-f0-9]{16}$/.test(database));
assert(mode === "replica" || mode === "standalone");
const host = "127.0.0.1:" + port;
const uri = "mongodb://" + host + "/?directConnection=true";
const admin = new mongoose.mongo.MongoClient(uri);
await admin.connect();
const db = admin.db("admin");
const version = (await db.command({ buildInfo: 1 })).version;
if (mode === "replica") {
  await db.command({ replSetInitiate: { _id:"ebreLocal", members:[{ _id:0, host }] } });
  for(let i=0; i<100 && !(await db.command({hello:1})).isWritablePrimary; i++) await Bun.sleep(150);
  assert.equal((await db.command({hello:1})).isWritablePrimary,true);
}
await admin.close();
process.env.MONGO_URI = uri;
const app = (await import("../src/index")).default;
const server = Bun.serve({hostname:"127.0.0.1", port:0, fetch:app.fetch});
const { Cart } = await import("../src/models/cart");
const { CartReceipt } = await import("../src/models/cart-receipt");
const { Product } = await import("../src/models/product");
const { Session } = await import("../src/models/session");
const { User } = await import("../src/models/user");
const { PendingAgentAction } = await import("../src/models/pending-agent-action");
const { AuditLog } = await import("../src/models/audit-log");
const { Message } = await import("../src/models/message");
const { AgentActionTrace } = await import("../src/models/agent-action-trace");
const { AgentToolCall } = await import("../src/models/agent-tool-call");
const { hashText, SESSION_COOKIE_NAME } = await import("../src/services/auth-service");
let checks = 0;
function pass(name:string, values:object={}) {
  checks++;
  console.log(JSON.stringify({check:name,...values}));
}
try {
  const health = await fetch(new URL("/healthz",server.url));
  assert.equal(health.status,200);
  assert.equal(mongoose.connection.name,database);
  await Promise.all([Cart.init(),CartReceipt.init(),Product.init(),PendingAgentAction.init(),Message.init(),
    Session.init(),User.init(),AuditLog.init(),AgentActionTrace.init(),AgentToolCall.init()]);
  pass("database ready",{version,mode});
  const prod = new Types.ObjectId();
  await Product.collection.insertOne({_id:prod,name:"Local fixture",slug:"fixture",
    stock:100,sellingPrice:12,status:true,updatedAt:new Date()});
  async function identity(userId?:string) {
    const token = randomBytes(24).toString("hex");
    const email = token.slice(0,12)+"@example.invalid";
    const uid = userId ?? String((await User.create({name:"Fixture",passwordHash:"disabled",
      email,emailNormalized:email}))._id);
    const session = await Session.create({userId:uid,sessionTokenHash:hashText(token),
      expiresAt:new Date(Date.now()+600000)});
    const post = async (path:string,body:object={},target=server.url) => {
      const response = await fetch(new URL("/api/agent-actions/"+path,target),{
        method:"POST",headers:{Cookie:SESSION_COOKIE_NAME+"="+token,"Content-Type":"application/json",
          Origin:"http://localhost:3000"},body:JSON.stringify(body)});
      const data = await response.json();
      return {code:response.status, data};
    };
    const create = (quantity=1)=>post("pending",{actionType:"cart_add_item",productSlug:"fixture",quantity});
    async function stage(quantity=1) {
      const response = await create(quantity);
      assert.equal(response.code,200,response.data.message);
      return String(response.data.pendingAction.id);
    }
    const approve = (id:string)=>post(id+"/approve");
    return {uid,session,create,stage,approve,post};
  }
  const owner = await identity();
  const userId=owner.uid;
  const key=process.env.CART_RELEASE_KEY;
  process.env.CART_RELEASE_KEY="";
  assert.equal((await owner.create()).code,503);
  assert.equal(await PendingAgentAction.countDocuments(),0);
  process.env.CART_RELEASE_KEY=key!;
  pass("missing key blocks staging");
  const id=await owner.stage(2);
  assert.equal(await owner.stage(2),id);
  assert.equal(await Cart.countDocuments(),0);
  assert.equal(await CartReceipt.countDocuments(),0);
  pass("proposal creates no cart effect");
  if (mode==="standalone") {
    assert.equal((await owner.approve(id)).code,503);
    assert.equal(await Cart.countDocuments(),0);
    assert.equal(await CartReceipt.countDocuments(),0);
    assert.equal((await PendingAgentAction.findById(id))?.status,"pending");
    pass("unsupported transactions leave proposal and cart unchanged");
  } else {
    const second = await identity(userId);
    const other = await identity();
    assert.equal((await second.approve(id)).code,403);
    assert.equal((await other.approve(id)).code,404);
    assert.equal(await Cart.countDocuments(),0);
    pass("different session and principal refused");
    const different=await owner.stage(3);
    assert.notEqual(id,different);
    pass("changed quantity produces separate proposal");
    const msg=await Message.create({conversationId:new Types.ObjectId(),userId,role:"assistant",content:"fixture",
      attachments:[{actionId:id,status:"pending"}],metadata:{pendingAction:{id,status:"pending"}}});
    // A real database validator rejects the receipt after the cart write.
    const coll=CartReceipt.collection.name;
    await mongoose.connection.db!.command({collMod:coll,validator:{quantity:{$gt:999}}});
    const beforeTrace=await AgentActionTrace.countDocuments();
    const failed=await owner.approve(id);
    assert.equal(failed.code,503);
    assert.equal((await PendingAgentAction.findById(id))?.status,"pending");
    assert.equal(await Cart.countDocuments(),0);
    assert.equal(await CartReceipt.countDocuments(),0);
    assert.equal(await AgentActionTrace.countDocuments(),beforeTrace);
    assert.equal(await AgentToolCall.countDocuments(),0);
    assert.equal(await AuditLog.countDocuments({eventType:"CART_ADD_EXECUTED"}),0);
    assert.equal((await Session.collection.findOne({_id:owner.session._id}))?.releaseFence,undefined);
    pass("forced receipt failure rolls back transaction");
    await mongoose.connection.db!.command({collMod:coll,validator:{}});
    const audits=AuditLog.collection.name;
    await mongoose.connection.db!.command({collMod:audits,validator:{eventType:{$ne:"CART_ADD_EXECUTED"}}});
    assert.equal((await owner.approve(id)).code,503);
    assert.equal(await CartReceipt.countDocuments(),0);
    assert.equal(await Cart.countDocuments(),0);
    assert.equal(await AuditLog.countDocuments({eventType:"CART_ADD_APPROVED"}),0);
    assert.equal(await AgentToolCall.countDocuments(),0);
    assert.equal((await PendingAgentAction.findById(id))?.status,"pending");
    await mongoose.connection.db!.command({collMod:audits,validator:{}});
    pass("late audit rejection rolls back receipt and earlier writes");
    const approved=await owner.approve(id);
    assert.equal(approved.code,200,approved.data.message);
    assert.equal(approved.data.currentEffect,"verified");
    assert.equal(approved.data.replay,false);
    assert.equal(approved.data.cart.itemCount,2);
    assert.equal(await CartReceipt.countDocuments(),1);
    assert.equal(await AuditLog.countDocuments({eventType:"CART_ADD_EXECUTED"}),1);
    assert.equal(await AgentToolCall.countDocuments(),1);
    assert.equal((await PendingAgentAction.findById(id))?.status,"executed");
    assert.equal((await Message.findById(msg._id))?.attachments[0].status,"executed");
    pass("retry commits cart receipt action audit and message");
    const replay=await owner.approve(id);
    assert.equal(replay.data.replay,true);
    assert.equal(replay.data.cart.itemCount,2);
    assert.equal((await owner.approve(different)).code,409);
    pass("idempotent retry and stale competing proposal");
    const fresh=await owner.stage();
    const cart=await Cart.findOne({userId});
    assert(cart);
    cart.items[0].quantity++;
    await cart.save();
    cart.items[0].quantity--;
    await cart.save();
    assert.equal((await owner.approve(fresh)).data.error,"stale_cart");
    await PendingAgentAction.deleteOne({_id:id});
    const past=await owner.approve(id);
    assert.equal(past.data.currentEffect,"changed");
    assert.equal(past.data.replay,true);
    pass("version change survives value restoration and proposal deletion");
    await CartReceipt.updateOne({_id:id},{$set:{quantity:6}});
    assert.equal((await owner.approve(id)).data.error,"invalid_evidence");
    pass("altered receipt cannot authorize or verify");
    const retired=await second.stage();
    process.env.CART_RELEASE_KEY=randomBytes(32).toString("hex");
    assert.equal((await second.approve(retired)).data.error,"invalid_evidence");
    process.env.CART_RELEASE_KEY=key!;
    pass("different signing key rejects previous grant");
    const stale=await owner.stage();
    await Product.updateOne({_id:prod},{$inc:{sellingPrice:1}});
    assert.equal((await owner.approve(stale)).data.error,"stale_action");
    pass("catalog drift refused");
    const edited=await other.stage();
    await PendingAgentAction.updateOne({_id:edited},{$set:{"preview.quantity":3,"payload.quantity":3}});
    assert.equal((await other.approve(edited)).data.error,"invalid_evidence");
    assert.equal(await Cart.countDocuments({userId:other.uid}),0);
    pass("matching edits to preview and payload refused");
    const declined=await other.stage();
    assert.equal((await other.post(declined+"/decline")).code,200);
    assert.equal((await other.approve(declined)).code,409);
    pass("decline prevents release");
    const expired=await other.stage();
    await PendingAgentAction.updateOne({_id:expired},{$set:{expiresAt:new Date(0)}});
    assert([404,410].includes((await other.approve(expired)).code));
    pass("expired or TTL-deleted proposal refused");
    const revoked=await other.stage();
    await Session.updateOne({_id:other.session._id},{$set:{revokedAt:new Date()}});
    assert.equal((await other.approve(revoked)).code,401);
    pass("revoked session refused");
    for (const kind of ["same","distinct"]) {
      const client=await identity();
      const first=await client.stage();
      const ids=kind==="same"?Array(6).fill(first):[first,await client.stage(2)];
      const results=await Promise.all(ids.map(id=>client.approve(id)));
      const codes=results.map(r=>r.code);
      assert.equal(results.filter(r=>r.code===200 && !r.data.replay).length,1);
      assert.equal(await CartReceipt.countDocuments({userId:client.uid}),1);
      assert.equal(await AuditLog.countDocuments({userId:client.uid,eventType:"CART_ADD_EXECUTED"}),1);
      const item=(await Cart.findOne({userId:client.uid}))!.items[0];
      assert.equal(item.quantity,results.find(r=>r.code===200)!.data.quantity);
      if(kind==="same") assert(codes.every(c=>c===200));
      else assert.deepEqual(codes.sort(),[200,409]);
      pass(kind+" proposal race",{codes,commits:1});
    }
    // One product, separate users. Time only the HTTP approval including response parsing.
    for (const workers of [1,4]) {
      const elapsed:number[]=[];
      for(let n=0;n<8;n+=workers) {
        const jobs=await Promise.all(Array.from({length:workers},async()=>{
          const person=await identity();
          return {person,proposal:await person.stage()};
        }));
        elapsed.push(...await Promise.all(jobs.map(async({person,proposal})=>{
          const start=performance.now();
          const response=await person.approve(proposal);
          const duration=performance.now()-start;
          assert.equal(response.code,200,response.data.message);
          assert.equal(response.data.currentEffect,"verified");
          assert.equal(response.data.replay,false);
          assert.equal(response.data.cart.itemCount,1);
          return duration;
        })));
      }
      console.log(JSON.stringify({workers,approval_ms:elapsed}));
    }
    if (process.env.EBRE_MULTI_PROCESS === "1") {
      const { checkAcrossProcesses, checkLostResponse } = await import("./multi-instance-release");
      const person = await identity();
      const proposal = await person.stage(2);
      await checkAcrossProcesses(person.uid, proposal, url => person.post(proposal+"/approve", {}, url));
      pass("concurrent application processes and restart", {writers:2, commits:1, quantity:2});
      const lost = await identity();
      const interrupted = await lost.stage(2);
      await checkLostResponse(lost.uid, interrupted, url => lost.post(interrupted+"/approve", {}, url));
      pass("lost HTTP response after commit and restart", {exitCode:73, commits:1, quantity:2});
    }
  }
  console.log(JSON.stringify({checks,mode,passed:true}));
} finally { server.stop(true); await mongoose.disconnect(); }
