import { Schema, model, InferSchemaType, Types } from "mongoose";

const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    conversationId: { type: Types.ObjectId, ref: "Conversation", index: true },
    messageId: { type: Types.ObjectId, ref: "Message", index: true },
    actionType: {
      type: String,
      enum: ["cart_add_item", "cart_update_item", "checkout_confirm"],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "executing", "declined", "expired", "executed", "failed"],
      required: true,
      default: "pending",
      index: true,
    },
    payload: {
      productId: { type: String },
      productSlug: { type: String },
      productName: { type: String },
      quantity: { type: Number },
      priceSnapshot: { type: Number },
      source: { type: String },
    },
    preview: {
      title: { type: String, required: true },
      description: { type: String },
      productName: { type: String },
      price: { type: Number },
      quantity: { type: Number },
      safetyProfile: { type: String },
      imageUrl: { type: String },
    },
    expiresAt: { type: Date, required: true },
    approvedAt: { type: Date },
    declinedAt: { type: Date },
    executedAt: { type: Date },
    failureReason: { type: String },
    releaseProof: {
      sessionId: String,
      stateHash: String,
      observationHash: String,
      seal: String,
    },
  },
  { timestamps: true }
);

// TTL Index for MongoDB auto-expiration
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const PendingAgentAction = model("PendingAgentAction", schema);
export type PendingAgentAction = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
