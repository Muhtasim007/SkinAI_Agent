import { Schema, model, InferSchemaType, Types } from "mongoose";

const schema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: "User", index: true },
    eventType: { type: String, required: true, trim: true, index: true },
    ipHash: { type: String, trim: true },
    userAgent: { type: String, trim: true, maxlength: 500 },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

schema.index({ createdAt: -1 });

export const AuditLog = model("AuditLog", schema);
export type AuditLog = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
