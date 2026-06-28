import { Schema, model, InferSchemaType, Types } from "mongoose";

export const OrderStatus = [
  "created",
  "processing",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
] as const;

const orderItemSchema = new Schema(
  {
    productId: { type: Types.ObjectId, ref: "Product", required: true },
    productSlug: { type: String, trim: true },
    nameSnapshot: { type: String, required: true, trim: true },
    unitPriceSnapshot: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1, max: 20 },
  },
  { _id: false },
);

const trackingEventSchema = new Schema(
  {
    status: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    timestamp: { type: Date, required: true, default: Date.now },
  },
  { _id: false },
);

const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    orderNumber: { type: String, required: true, unique: true, index: true },
    checkoutSessionId: {
      type: Types.ObjectId,
      ref: "CheckoutSession",
      required: true,
      index: true,
    },
    cartId: { type: Types.ObjectId, ref: "Cart", required: true, index: true },
    items: { type: [orderItemSchema], required: true, default: [] },
    subtotal: { type: Number, required: true, min: 0 },
    status: { type: String, enum: OrderStatus, default: "created", index: true },
    trackingNumber: { type: String, required: true, unique: true, index: true },
    trackingEvents: { type: [trackingEventSchema], default: [] },
    paymentMode: {
      type: String,
      enum: ["sandbox_no_payment"],
      required: true,
      default: "sandbox_no_payment",
    },
    paymentStatus: {
      type: String,
      enum: ["not_collected", "sandbox_confirmed"],
      required: true,
      default: "sandbox_confirmed",
    },
    safetyNoticeAccepted: { type: Boolean, required: true, default: false },
  },
  { timestamps: true },
);

schema.index({ userId: 1, createdAt: -1 });

export const Order = model("Order", schema);
export type Order = InferSchemaType<typeof schema> & { _id: Types.ObjectId };
