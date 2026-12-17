// Executed only in the isolated Bun test workspace by profile.py.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import mongoose, { Types } from "mongoose";

const { EBRE_PORT, NODE_ENV, MONGO_DB_NAME } = process.env;
assert(NODE_ENV === "test" && EBRE_PORT && /^\d+$/.test(EBRE_PORT));
assert(MONGO_DB_NAME && /^profile_[0-9a-f]{16}$/.test(MONGO_DB_NAME));
const host = "127.0.0.1:" + EBRE_PORT;
const uri = "mongodb://" + host + "/?directConnection=true";
const admin = new mongoose.mongo.MongoClient(uri);
await admin.connect();
const db = admin.db("admin");
await db.command({replSetInitiate:{_id:"profile", members:[{_id:0, host}]}});
for (let i=0; i<150 && !(await db.command({hello:1})).isWritablePrimary; i++) await Bun.sleep(150);
assert((await db.command({hello:1})).isWritablePrimary);
process.env.MONGO_URI = uri;
const app = (await import("../src/index")).default;
const server = Bun.serve({hostname:"127.0.0.1",port:0,fetch:app.fetch});
const { Cart } = await import("../src/models/cart");
const { Product } = await import("../src/models/product");
const { Session } = await import("../src/models/session");
const { User } = await import("../src/models/user");
const { CartReceipt } = await import("../src/models/cart-receipt");
const { hashText, SESSION_COOKIE_NAME } = await import("../src/services/auth-service");

async function client() {
  const token = randomBytes(24).toString("hex");
  const email = token.slice(0,16)+"@example.invalid";
  const userId = String((await User.create({name:"Fixture", email, emailNormalized:email,
    passwordHash:"disabled"}))._id);
  await Session.create({userId, sessionTokenHash:hashText(token), expiresAt:new Date(Date.now()+600000)});
  async function post(path:string, body:object) {
    const response = await fetch(new URL("/api/"+path,server.url), {method:"POST",
      headers:{Cookie:SESSION_COOKIE_NAME+"="+token, "Content-Type":"application/json",
        Origin:"http://localhost:3000"},body:JSON.stringify(body)});
    const result = await response.json();
    assert.equal(response.status,200,result.message);
    return result;
  }
  return {userId, post, proposal:""};
}

type Client = Awaited<ReturnType<typeof client>>;
type Operation = "direct" | "stage" | "approve";
async function execute(op:Operation, person:Client) {
  const item = {productSlug:"fixture",quantity:1};
  const start = performance.now();
  const data = op === "stage" ? await person.post("agent-actions/pending",{actionType:"cart_add_item", ...item})
    : op === "approve" ? await person.post("agent-actions/"+person.proposal+"/approve",{})
    : await person.post("cart/items",item);
  const latency = performance.now()-start;
  if (op === "stage") {
    person.proposal = data.pendingAction.id;
    assert(person.proposal);
  } else {
    assert.equal(data.cart.itemCount,1);
    if (op === "approve") {
      assert.equal(data.currentEffect,"verified");
      assert.equal(data.replay,false);
    }
  }
  return latency;
}

async function burst(clients:Client[], op:Operation, workers:number, block:number) {
  const ms:number[] = [];
  const usage = process.cpuUsage();
  const t = performance.now();
  for (let i=0; i<clients.length; i+=workers) {
    ms.push(...await Promise.all(clients.slice(i,i+workers).map(c=>execute(op,c))));
  }
  const wall = performance.now()-t;
  const cpu = process.cpuUsage(usage);
  const rss = process.memoryUsage().rss;
  const mongoResident = (await db.command({serverStatus:1})).mem.resident;
  const userId = {$in:clients.map(c=>c.userId)};
  const carts = await Cart.find({userId}).lean();
  assert.equal(carts.length,op === "stage" ? 0 : clients.length);
  for (const cart of carts) {
    assert.equal(cart.items.length,1);
    assert.equal(cart.items[0].quantity,1);
    assert.equal(cart.items[0].unitPriceSnapshot,12);
  }
  const receipts = await CartReceipt.countDocuments({userId});
  assert.equal(receipts,op === "approve" ? clients.length : 0);
  console.log(JSON.stringify({block, workers, op, ms, wall, cpu_us:cpu.user+cpu.system,
    bun_rss_bytes:rss, mongo_resident_mb:mongoResident, carts:carts.length, receipts}));
}

try {
  const health = await fetch(new URL("/healthz",server.url));
  assert.equal(health.status,200);
  assert.equal(mongoose.connection.name,MONGO_DB_NAME);
  await Promise.all(Object.values(mongoose.models).map(model=>model.init()));
  await Product.collection.insertOne({_id:new Types.ObjectId(),name:"Fixture",slug:"fixture",
    stock:1000,sellingPrice:12,status:true,updatedAt:new Date()});
  console.log(JSON.stringify({mongo:(await db.command({buildInfo:1})).version,bun:Bun.version}));
  const selected = Number(process.env.EBRE_BLOCK);
  assert(Number.isInteger(selected) && selected >= 0 && selected < 4);
  for (const block of [-1,selected]) {
    const order = block<0 ? [2] : [[1,4,8],[8,4,1],[4,8,1],[1,8,4]][block];
    for (const workers of order) {
      const n = block<0 ? 2 : 8;
      const users = await Promise.all(Array.from({length:2*n},()=>client()));
      const direct = () => burst(users.slice(0,n),"direct",workers,block);
      const guarded = async () => {
        const group = users.slice(n);
        await burst(group,"stage",workers,block);
        await burst(group,"approve",workers,block);
      };
      if (block%2 === 0) { await direct(); await guarded(); }
      else { await guarded(); await direct(); }
    }
  }
  console.log(JSON.stringify({complete:true}));
} finally {
  server.stop(true);
  await mongoose.disconnect();
  await admin.close();
}
