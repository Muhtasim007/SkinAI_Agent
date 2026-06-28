import { Schema, model, InferSchemaType, Types } from "mongoose";

const schema = new Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    researchConsent: { type: Boolean, default: false },
    visualComparisonConsent: { type: Boolean, default: false },
    anonymizedResearchShare: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const UserConsent = model("UserConsent", schema);
export type UserConsent = InferSchemaType<typeof schema> & { _id: Types.ObjectId };
