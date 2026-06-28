import { Schema, model, InferSchemaType, Types } from "mongoose";

const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    type: {
      type: String,
      enum: ["morning_routine", "evening_routine", "patch_test", "weekly_photo", "sunscreen"],
      required: true,
      index: true,
    },
    enabled: { type: Boolean, default: true, required: true },
    timeOfDay: { type: String, trim: true }, // e.g. "08:00"
    daysOfWeek: { type: [Number], default: [0, 1, 2, 3, 4, 5, 6] }, // 0=Sunday, 1=Monday...
    message: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

schema.index({ userId: 1, type: 1 });

export const Reminder = model("Reminder", schema);
export type Reminder = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
