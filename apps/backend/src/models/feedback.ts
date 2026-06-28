import { Schema, model, InferSchemaType, Types } from "mongoose";

const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    targetType: {
      type: String,
      enum: ["report", "recommendation", "product", "evidence", "routine"],
      default: "recommendation",
      index: true,
    },
    targetId: { type: String, trim: true, index: true },
    reportId: { type: String, index: true },
    productId: { type: Types.ObjectId, ref: "Product" },
    orderId: { type: Types.ObjectId, ref: "Order" },
    recommendationGroundingId: {
      type: Types.ObjectId,
      ref: "RecommendationGrounding",
    },
    rating: { type: Number, min: 1, max: 5 },
    helpful: { type: Boolean },
    clarity: { type: Number, min: 1, max: 5 },
    safetyConcern: { type: Boolean },
    irritationReported: { type: Boolean },
    comment: { type: String, trim: true, maxlength: 2000 },
  },
  { timestamps: true },
);

schema.index({ userId: 1, createdAt: -1 });

export const Feedback = model("Feedback", schema);
export type Feedback = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
