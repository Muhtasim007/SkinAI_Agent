import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import mongoose, { Types, type ClientSession, type HydratedDocument } from "mongoose";
import { currentSessionId } from "../middleware/auth";
import { Cart } from "../models/cart";
import { Product } from "../models/product";
import { Session } from "../models/session";
import { CartReceipt, type ReceiptFields } from "../models/cart-receipt";
import { PendingAgentAction } from "../models/pending-agent-action";
import { AuditLog } from "../models/audit-log";
import { AgentActionTrace } from "../models/agent-action-trace";
import { AgentToolCall } from "../models/agent-tool-call";
import { serializeCart } from "./cart-service";
import { AppError } from "./errors";
import { withProductTurn } from "./product-writer";

type Proposal = HydratedDocument<PendingAgentAction>;
type Quote = {
  _id: Types.ObjectId; name: string; slug?: string; stock?: number | null;
  sellingPrice?: number | null; updatedAt?: Date; status: boolean;
};
const digest = (values: unknown[]) => createHash("sha256").update(JSON.stringify(values)).digest("hex");
function mac(domain: string, values: unknown[]) {
  const key = process.env.CART_RELEASE_KEY;
  if (!key || !/^[0-9a-f]{64}$/i.test(key)) {
    throw new AppError("release_unavailable", "Cart approval requires a configured release key.", 503);
  }
  return createHmac("sha256", Buffer.from(key, "hex"))
    .update(JSON.stringify(["cart-release-v1", mongoose.connection.name, domain, ...values])).digest("hex");
}

function verify(seal: string | null | undefined, expected: string) {
  if (!seal || !/^[0-9a-f]{64}$/.test(seal) ||
      !timingSafeEqual(Buffer.from(seal, "hex"), Buffer.from(expected, "hex"))) {
    throw new AppError("invalid_evidence", "The action evidence could not be verified.", 409);
  }
}

function scope(userId: string) {
  const session = currentSessionId(userId);
  if (!session) throw new AppError("session_required", "Sign in to approve cart changes.", 403);
  return session;
}

function cartHash(cart: HydratedDocument<Cart> | null) {
  return digest(cart ? [cart._id, cart.userId, cart.status, cart.__v, cart.items.map(i =>
    [i.productId, i.productSlug, i.nameSnapshot, i.unitPriceSnapshot, i.quantity])] : [null]);
}

function observation(p: Quote) {
  return digest([p._id, p.name, p.slug, p.sellingPrice, p.stock, p.status, p.updatedAt]);
}

function proposalSeal(a: Proposal) {
  const b = a.payload, v = a.preview, e = a.releaseProof;
  return mac("proposal", [a._id, a.userId, e?.sessionId, a.actionType, a.conversationId, a.messageId,
    a.expiresAt, b?.productId, b?.productSlug, b?.productName, b?.quantity, b?.priceSnapshot, b?.source,
    v?.title, v?.description, v?.productName, v?.price, v?.quantity, v?.safetyProfile, v?.imageUrl,
    e?.observationHash, e?.stateHash]);
}

function receiptSeal(id: Types.ObjectId, r: Omit<ReceiptFields, "seal">) {
  return mac("commit", [id, r.userId, r.sessionId, r.proposalSeal, r.observationHash,
    r.beforeHash, r.afterHash, r.productId, r.productName, r.quantity, r.unitPrice, r.cartId, r.approvedAt]);
}

// The evidence is the server's normalized catalog observation. No model text is trusted.
export async function sealCartProposal(a: Proposal, product: Quote) {
  const sessionId = scope(a.userId);
  const cart = await Cart.findOne({ userId: a.userId, status: "active" });
  a.set("releaseProof", { sessionId, stateHash: cartHash(cart), observationHash: observation(product) });
  a.set("releaseProof.seal", proposalSeal(a));
}

export function reusableProposal(previous: Proposal, next: Proposal) {
  const a = previous.releaseProof, b = next.releaseProof;
  if (!a?.seal || !b || a.sessionId !== b.sessionId || a.stateHash !== b.stateHash ||
      a.observationHash !== b.observationHash || previous.payload?.quantity !== next.payload?.quantity ||
      previous.payload?.source !== next.payload?.source ||
      String(previous.conversationId) !== String(next.conversationId) ||
      String(previous.messageId) !== String(next.messageId)) return false;
  return a.seal === proposalSeal(previous);
}

type Notify = (session: ClientSession) => Promise<void>;
const options = { readConcern: { level: "snapshot" as const }, writeConcern: { w: "majority" as const },
  readPreference: "primary" as const };

export async function approveCart(userId: string, id: Types.ObjectId, notify: Notify) {
  const sessionId = scope(userId);
  const conn = mongoose.connection;
  try {
    const write = () => conn.transaction(async session => {
      const prior = await CartReceipt.findById(id).session(session);
      if (prior) {
        if (prior.userId !== userId || prior.sessionId !== sessionId) {
          throw new AppError("not_found", "Action not found.", 404);
        }
        verify(prior.seal, receiptSeal(id, prior));
        return true;
      }
      const action = await PendingAgentAction.findOne({ _id: id, userId }).session(session);
      if (!action) throw new AppError("not_found", "Action not found.", 404);
      if (action.status !== "pending" || action.actionType !== "cart_add_item") {
        throw new AppError("invalid_status", "Action cannot be approved.", 409);
      }
      if (action.expiresAt <= new Date()) throw new AppError("expired", "Action has expired.", 410);
      const proof = action.releaseProof;
      if (!proof?.sessionId || proof.sessionId !== sessionId) {
        throw new AppError("session_mismatch", "Request a new proposal in this session.", 403);
      }
      verify(proof.seal, proposalSeal(action));
      const q = action.payload;
      const v = action.preview;
      if (!q?.productId || !q.productName || !q.quantity || !Number.isInteger(q.quantity) ||
          q.quantity < 1 || q.quantity > 20 || typeof q.priceSnapshot !== "number" ||
          !Number.isFinite(q.priceSnapshot) || !v || v.productName !== q.productName ||
          v.price !== q.priceSnapshot || v.quantity !== q.quantity ||
          !proof.observationHash || !proof.stateHash || !proof.seal) {
        throw new AppError("invalid_action", "Invalid cart quote.", 409);
      }
      // Force write conflicts with concurrent revocation or catalog changes. A snapshot
      // read alone cannot exclude a write to a different document at release time.
      const live = await Session.updateOne({ _id: sessionId, userId, revokedAt: { $exists: false },
        $expr: { $gt: ["$expiresAt", "$$NOW"] } }, { $inc: { releaseFence: 1 } },
        { session, timestamps: false });
      if (live.matchedCount !== 1) throw new AppError("session_invalid", "Session unavailable.", 403);
      const p = await Product.findOneAndUpdate({ _id: q.productId, status: true },
        { $inc: { releaseFence: 1 } }, { session, timestamps: false, returnDocument: "after" })
        .select("_id name slug sellingPrice stock status updatedAt").lean();
      if (!p || observation(p) !== proof.observationHash || p.name !== q.productName ||
          p.sellingPrice !== q.priceSnapshot || p.slug !== q.productSlug) {
        throw new AppError("stale_action", "Product changed. Request a new quote.", 409);
      }
      const current = await Cart.findOne({ userId, status: "active" }).session(session);
      if (cartHash(current) !== proof.stateHash) {
        throw new AppError("stale_cart", "Cart changed. Review a new proposal.", 409);
      }
      const cart = current ?? new Cart({ userId, status: "active", items: [] });
      const line = cart.items.find(item => item.productId.equals(p._id));
      const total = (line?.quantity ?? 0) + q.quantity;
      if (total > 20 || typeof p.stock !== "number" || p.stock < total ||
          (line && (line.unitPriceSnapshot !== p.sellingPrice || line.nameSnapshot !== p.name))) {
        throw new AppError("invalid_quantity_or_quote", "Cart line or availability changed.", 409);
      }
      const now = new Date();
      if (line) {
        line.quantity = total;
        line.updatedAt = now;
      } else {
        cart.items.push({ productId: p._id, productSlug: p.slug, nameSnapshot: p.name,
          unitPriceSnapshot: p.sellingPrice, quantity: total, addedAt: now, updatedAt: now });
      }
      const trace = new AgentActionTrace({ userId, conversationId: action.conversationId,
        messageId: action.messageId, intent: "cart_action", tools: ["cart_add_item"],
        finalStatus: "success", userSafeNotes: ["Approved cart addition"] });
      await trace.save({ session });
      cart.lastActionTraceId = trace._id;
      await cart.save({ session });
      const body = { userId, sessionId, proposalSeal: proof.seal, observationHash: proof.observationHash,
        beforeHash: proof.stateHash, afterHash: cartHash(cart), productId: q.productId,
        productName: q.productName, quantity: q.quantity, unitPrice: q.priceSnapshot,
        cartId: String(cart._id), approvedAt: now };
      await new CartReceipt({ _id: id, ...body, seal: receiptSeal(id, body) }).save({ session });
      await new AgentToolCall({ userId, actionTraceId: trace._id, conversationId: action.conversationId,
        messageId: action.messageId, toolName: "cart_add_item", toolCategory: "cart", status: "success",
        inputSummary: { productId: q.productId, quantity: q.quantity },
        outputSummary: { cartId: body.cartId, itemCount: cart.items.length } }).save({ session });
      for (const eventType of ["CART_ADD_APPROVED", "CART_ADD_EXECUTED"]) {
        await new AuditLog({ userId, eventType, metadata: { pendingActionId: String(id),
          productId: q.productId, quantity: q.quantity } }).save({ session });
      }
      await notify(session);
      const consumed = await PendingAgentAction.updateOne({ _id: id, userId, status: "pending",
        "releaseProof.seal": proof.seal, $expr: { $gt: ["$expiresAt", "$$NOW"] } },
        { $set: { status: "executed", approvedAt: now, executedAt: new Date() } }, { session });
      if (consumed.modifiedCount !== 1) throw new AppError("expired", "Approval expired.", 410);
      return false;
    }, options);

    // This lookup is only a scheduling hint. Missing, stale or incorrect hints
    // cannot authorize anything. The writer re-reads every input after admission.
    const hint = process.env.CART_RELEASE_SCHEDULING === "off" ? null :
      await PendingAgentAction.findOne({ _id: id, userId, status: "pending",
        "releaseProof.sessionId": sessionId }).select("payload.productId").lean();
    const product = hint?.payload?.productId;
    const replay = product ? await withProductTurn(product, write) : await write();

    // Release the turn before recovery. Read on a new snapshot.
    return await conn.transaction(async session => {
      const r = await CartReceipt.findOne({ _id: id, userId, sessionId }).session(session);
      if (!r) throw new AppError("unknown_outcome", "Cannot verify the committed receipt.", 503);
      verify(r.seal, receiptSeal(id, r));
      const cart = await Cart.findOne({ userId, status: "active" }).session(session);
      const matches = cartHash(cart) === r.afterHash;
      return { success: true, status: "executed", replay, receiptId: String(id),
        currentEffect: matches ? "verified" : "changed",
        message: matches ? (replay ? "This action was already executed." : "Added to cart successfully.")
          : "The addition was recorded. The cart has since changed.",
        productName: r.productName, quantity: r.quantity, cart: cart ? serializeCart(cart) : null };
    }, options);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("release_unconfirmed", "Cannot confirm release. Retry the same action ID.", 503);
  }
}
