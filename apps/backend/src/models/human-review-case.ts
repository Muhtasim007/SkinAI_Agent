import { Schema, model, InferSchemaType, Types } from "mongoose";

const schema = new Schema(
  {
    userId: { type: String, index: true },
    conversationId: { type: Types.ObjectId, ref: "Conversation" },
    reportId: { type: String, index: true },
    scope: { type: String, required: true },
    reasonCodes: { type: [String], default: [] },
    safetyTriage: { type: String },
    status: {
      type: String,
      enum: ["open", "reviewed", "dismissed"],
      required: true,
      default: "open",
    },
  },
  { timestamps: true },
);

schema.index({ status: 1, createdAt: -1 });

export const HumanReviewCase = model("HumanReviewCase", schema);
export type HumanReviewCase = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
