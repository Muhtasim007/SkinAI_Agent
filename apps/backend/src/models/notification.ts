import { Schema, model, InferSchemaType, Types } from "mongoose";

const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    type: {
      type: String,
      enum: ["routine", "patch_test", "follow_up_report", "sunscreen", "feedback", "system"],
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["unread", "read", "dismissed"],
      default: "unread",
      index: true,
    },
    actionHref: { type: String, trim: true },
    scheduledFor: { type: Date, default: Date.now },
    deliveredAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

schema.index({ userId: 1, status: 1, createdAt: -1 });

export const Notification = model("Notification", schema);
export type Notification = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
