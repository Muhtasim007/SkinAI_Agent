import { Schema, model, InferSchemaType, Types } from "mongoose";

const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    scenario: { type: String, required: true, trim: true },
    feature: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["pass", "fail", "blocked", "not_run"],
      required: true,
    },
    notes: { type: String, trim: true, maxlength: 4000 },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
);

schema.index({ userId: 1, createdAt: -1 });

export const EvaluationLog = model("EvaluationLog", schema);
export type EvaluationLog = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
