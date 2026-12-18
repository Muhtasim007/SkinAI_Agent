// Run through mongo-release.ts on its disposable replica set.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHmac } from "node:crypto";
import { createInterface } from "node:readline";
import { Cart } from "../src/models/cart";
import { CartReceipt } from "../src/models/cart-receipt";
import { AuditLog } from "../src/models/audit-log";
import { PendingAgentAction } from "../src/models/pending-agent-action";

type Reply = {code:number; data:{replay:boolean; currentEffect:string; receiptId:string}};

async function instance(crashAfterCommit = false) {
  const script = [
    'import app from "./src/index";',
    'import mongoose from "mongoose";',
    ...(crashAfterCommit ? [
      'const transaction = mongoose.connection.transaction.bind(mongoose.connection);',
      'mongoose.connection.transaction = async (...args) => {',
      '  const result = await transaction(...args);',
      '  if (result === false) process.exit(73);',
      '  return result;',
      '};',
    ] : []),
    'const server = Bun.serve({hostname:"127.0.0.1", port:0, fetch:app.fetch});',
    'console.log("MP1_READY " + server.url.href);',
  ].join("\n");
  const child = spawn(process.execPath, ["--no-env-file","--no-install","-e",script],
    {windowsHide:true, stdio:["ignore","pipe","inherit"]});
  const lines = createInterface({input:child.stdout});
  const ended = new Promise<void>((resolve,reject) => {
    child.once("error", reject);
    child.once("close", () => resolve());
  });
  async function stop() {
    if (child.exitCode === null) child.kill();
    await ended;
    lines.close();
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const url = await Promise.race([
      new Promise<URL>((resolve,reject) => {
        timer = setTimeout(() => reject(Error("Application startup timeout")), 30000);
        lines.on("line", line => {
          if (line.startsWith("MP1_READY ")) resolve(new URL(line.slice(10)));
        });
      }),
      ended.then(() => {throw Error("Application exited before readiness");}),
    ]);
    assert.equal(url.hostname,"127.0.0.1");
    assert.equal((await fetch(new URL("/healthz",url), {signal:AbortSignal.timeout(15000)})).status,200);
    return {url,stop,child,ended};
  } catch (error) {
    await stop();
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkAcrossProcesses(userId:string, id:string, approve:(url:URL)=>Promise<Reply>) {
  assert.match(process.env.MONGO_DB_NAME ?? "", /^ebre_[a-f0-9]{16}$/);
  assert.match(process.env.MONGO_URI ?? "", /^mongodb:\/\/127\.0\.0\.1:\d+\/\?directConnection=true$/);
  const first = await instance();
  try {
    const second = await instance();
    try {
      const replies = await Promise.all([approve(first.url),approve(second.url)]);
      for (const {code,data} of replies) {
        assert.equal(code,200);
        assert.equal(data.currentEffect,"verified");
        assert.equal(data.receiptId,id);
      }
      assert.deepEqual(replies.map(r=>r.data.replay).sort(),[false,true]);
    } finally {await second.stop();}
  } finally {await first.stop();}

  await verifyAfterRestart(userId,id,approve);
}

export async function checkLostResponse(userId:string, id:string, approve:(url:URL)=>Promise<Reply>) {
  assert.match(process.env.MONGO_DB_NAME ?? "", /^ebre_[a-f0-9]{16}$/);
  assert.match(process.env.MONGO_URI ?? "", /^mongodb:\/\/127\.0\.0\.1:\d+\/\?directConnection=true$/);
  const writer = await instance(true);
  try {
    await assert.rejects(approve(writer.url));
    await Promise.race([writer.ended, Bun.sleep(3000)]);
    assert.equal(writer.child.exitCode,73);
  } finally {
    await writer.stop();
  }
  assert.equal(await CartReceipt.countDocuments({_id:id,userId}),1);
  await verifyAfterRestart(userId,id,approve);
}

async function verifyAfterRestart(userId:string, id:string, approve:(url:URL)=>Promise<Reply>) {
  const restarted = await instance();
  try {
    const {data,code} = await approve(restarted.url);
    assert.equal(code,200);
    assert.equal(data.replay,true);
    assert.equal(data.currentEffect,"verified");
    assert.equal(data.receiptId,id);
  } finally {await restarted.stop();}
  const carts = await Cart.find({userId}).lean();
  const receipts = await CartReceipt.find({userId}).lean();
  assert.equal(carts.length,1);
  assert.equal(carts[0].items.length,1);
  assert.equal(carts[0].items[0].quantity,2);
  assert.equal(receipts.length,1);
  const r = receipts[0];
  assert.equal(String(r._id),id);
  assert.equal(r.cartId,String(carts[0]._id));
  assert.equal(r.productId,String(carts[0].items[0].productId));
  assert.equal(r.quantity,2);
  assert.equal(r.unitPrice,carts[0].items[0].unitPriceSnapshot);
  assert.equal((await PendingAgentAction.findById(id))?.status,"executed");
  assert.equal(await AuditLog.countDocuments({userId,eventType:"CART_ADD_EXECUTED"}),1);
  const fields = ["cart-release-v1",process.env.MONGO_DB_NAME,"commit",id,r.userId,r.sessionId,
    r.proposalSeal,r.observationHash,r.beforeHash,r.afterHash,r.productId,r.productName,
    r.quantity,r.unitPrice,r.cartId,r.approvedAt];
  const key = Buffer.from(process.env.CART_RELEASE_KEY!, "hex");
  assert.equal(createHmac("sha256",key).update(JSON.stringify(fields)).digest("hex"),r.seal);
}
