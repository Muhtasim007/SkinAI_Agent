import { Schema, model, InferSchemaType, Types } from "mongoose";

const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, maxlength: 320 },
    emailNormalized: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      trim: true,
      maxlength: 320,
    },
    passwordHash: { type: String, required: true },
    avatarUrl: { type: String, trim: true },
    role: {
      type: String,
      enum: ["user", "admin", "researcher"],
      required: true,
      default: "user",
      index: true,
    },
    emailVerified: { type: Boolean, required: true, default: false },
    accountStatus: {
      type: String,
      enum: ["active", "disabled", "pending_verification"],
      required: true,
      default: "active",
      index: true,
    },
    lastLoginAt: Date,
    passwordResetTokenHash: { type: String, index: true },
    passwordResetExpiresAt: Date,
  },
  { timestamps: true },
);

export const User = model("User", schema);
export type User = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
