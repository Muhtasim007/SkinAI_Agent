import { Schema, model, type InferSchemaType } from "mongoose";

// The pending row expires. The unique receipt key remains the action's consumption record.
const schema = new Schema({
  userId: { type: String, required: true },
  sessionId: { type: String, required: true },
  proposalSeal: { type: String, required: true },
  observationHash: { type: String, required: true },
  beforeHash: { type: String, required: true },
  afterHash: { type: String, required: true },
  productId: { type: String, required: true },
  productName: { type: String, required: true },
  quantity: { type: Number, required: true },
  unitPrice: { type: Number, required: true },
  cartId: { type: String, required: true },
  approvedAt: { type: Date, required: true },
  seal: { type: String, required: true },
}, { versionKey: false });
export const CartReceipt = model("CartReceipt", schema);
export type ReceiptFields = InferSchemaType<typeof schema>;
