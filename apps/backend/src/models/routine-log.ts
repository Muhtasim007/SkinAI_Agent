import { Schema, model, InferSchemaType, Types } from "mongoose";

const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    routineId: { type: Types.ObjectId, ref: "Routine", required: true, index: true },
    date: { type: String, required: true, trim: true },
    morningCompletedStepIds: { type: [String], default: [] },
    eveningCompletedStepIds: { type: [String], default: [] },
    irritationNote: { type: String, trim: true, maxlength: 2000 },
    skippedReason: { type: String, trim: true, maxlength: 1000 },
  },
  { timestamps: true },
);

schema.index({ userId: 1, routineId: 1, date: 1 }, { unique: true });

export const RoutineLog = model("RoutineLog", schema);
export type RoutineLog = InferSchemaType<typeof schema> & { _id: Types.ObjectId };
