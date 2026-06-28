import { Schema, model, InferSchemaType, Types } from "mongoose";

export const CheckoutSessionStatus = [
  "prepared",
  "confirmed",
  "expired",
  "cancelled",
] as const;

const checkoutItemSchema = new Schema(
  {
    productId: { type: Types.ObjectId, ref: "Product", required: true },
    productSlug: { type: String, trim: true },
    nameSnapshot: { type: String, required: true, trim: true },
    unitPriceSnapshot: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1, max: 20 },
  },
  { _id: false },
);

const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    cartId: { type: Types.ObjectId, ref: "Cart", required: true, index: true },
    status: {
      type: String,
      enum: CheckoutSessionStatus,
      default: "prepared",
      index: true,
    },
    itemsSnapshot: { type: [checkoutItemSchema], required: true, default: [] },
    subtotal: { type: Number, required: true, min: 0 },
    confirmCheckout: { type: Boolean, required: true, default: false },
    acceptNonMedicalDisclaimer: {
      type: Boolean,
      required: true,
      default: false,
    },
    acceptSandboxCheckout: { type: Boolean, required: true, default: false },
    createdOrderId: { type: Types.ObjectId, ref: "Order" },
    expiresAt: { type: Date },
  },
  { timestamps: true },
);

schema.index({ userId: 1, createdAt: -1 });

export const CheckoutSession = model("CheckoutSession", schema);
export type CheckoutSession = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
