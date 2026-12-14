import { Schema, model, InferSchemaType, Types } from "mongoose";

export const CartStatus = ["active", "checked_out", "abandoned"] as const;

const cartItemSchema = new Schema(
  {
    productId: { type: Types.ObjectId, ref: "Product", required: true },
    productSlug: { type: String, trim: true },
    nameSnapshot: { type: String, required: true, trim: true },
    unitPriceSnapshot: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1, max: 20 },
    addedAt: { type: Date, required: true, default: Date.now },
    updatedAt: { type: Date, required: true, default: Date.now },
  },
  { _id: false },
);

const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    items: { type: [cartItemSchema], default: [] },
    status: { type: String, enum: CartStatus, default: "active", index: true },
    lastActionTraceId: { type: Types.ObjectId, ref: "AgentActionTrace" },
  },
  { timestamps: true, optimisticConcurrency: true },
);

schema.index(
  { userId: 1, status: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "active" },
  },
);

export const Cart = model("Cart", schema);
export type Cart = InferSchemaType<typeof schema> & { _id: Types.ObjectId };
