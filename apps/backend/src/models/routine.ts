import { Schema, model, InferSchemaType, Types } from "mongoose";

const routineStepSchema = new Schema(
  {
    stepId: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    productId: { type: Types.ObjectId, ref: "Product" },
    productName: { type: String, trim: true },
    category: { type: String, trim: true },
    instructions: { type: String, trim: true },
    order: { type: Number, required: true, default: 0 },
  },
  { _id: false },
);

const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    sourceReportId: { type: String, trim: true, index: true },
    name: { type: String, required: true, trim: true, default: "Supportive skincare routine" },
    status: {
      type: String,
      enum: ["active", "paused", "archived"],
      required: true,
      default: "active",
      index: true,
    },
    safetyTriage: { type: String, trim: true },
    morningSteps: { type: [routineStepSchema], default: [] },
    eveningSteps: { type: [routineStepSchema], default: [] },
    cautionNotes: { type: [String], default: [] },
    avoidNotes: { type: [String], default: [] },
  },
  { timestamps: true },
);

schema.index({ userId: 1, status: 1, updatedAt: -1 });

export const Routine = model("Routine", schema);
export type Routine = InferSchemaType<typeof schema> & { _id: Types.ObjectId };
