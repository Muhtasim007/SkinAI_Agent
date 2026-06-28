import { Schema, model, InferSchemaType, Types } from "mongoose";

const schema = new Schema(
  {
    userId: { type: String, index: true },
    eventType: {
      type: String,
      enum: ["ERROR", "WARNING", "FALLBACK_USED", "GATEKEEPER_FAIL", "TRIAGE_RULE_TRIGGERED"],
      required: true,
      index: true,
    },
    message: { type: String, required: true },
    stack: { type: String },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

schema.index({ eventType: 1, createdAt: -1 });

export const SystemEvent = model("SystemEvent", schema);
export type SystemEvent = InferSchemaType<typeof schema> & { _id: Types.ObjectId };
