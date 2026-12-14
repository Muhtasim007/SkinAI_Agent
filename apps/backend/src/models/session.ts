import { Schema, model, InferSchemaType, Types } from "mongoose";

const schema = new Schema(
  {
    userId: { type: Types.ObjectId, ref: "User", required: true, index: true },
    sessionTokenHash: { type: String, required: true, unique: true, index: true },
    createdAt: { type: Date, required: true, default: Date.now },
    expiresAt: { type: Date, required: true },
    lastSeenAt: { type: Date, required: true, default: Date.now },
    userAgent: { type: String, trim: true, maxlength: 500 },
    ipHash: { type: String, trim: true },
    revokedAt: { type: Date, index: true },
    releaseFence: { type: Number, select: false },
  },
  { timestamps: true },
);

schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
schema.index({ userId: 1, revokedAt: 1, expiresAt: 1 });

export const Session = model("Session", schema);
export type Session = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
