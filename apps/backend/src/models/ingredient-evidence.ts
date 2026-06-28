import { Schema, model, InferSchemaType, Types } from "mongoose";

const schema = new Schema(
  {
    ingredientKey: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
    },
    evidenceType: {
      type: String,
      enum: ["ingredient_note", "guideline_note", "safety_note", "routine_note"],
      required: true,
    },
    concerns: {
      type: [String],
      default: [],
    },
    skinTypes: {
      type: [String],
      default: [],
    },
    triageCompatibility: {
      type: [String],
      enum: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
      default: [],
    },
    summary: {
      type: String,
      required: true,
      trim: true,
    },
    safetyNote: {
      type: String,
      trim: true,
    },
    sourceTitle: {
      type: String,
      required: true,
      trim: true,
    },
    sourceType: {
      type: String,
      enum: ["curated_internal", "guideline", "pubmed", "textbook", "label"],
      required: true,
      default: "curated_internal",
    },
    sourceUrl: {
      type: String,
      trim: true,
    },
    citationText: {
      type: String,
      trim: true,
    },
    evidenceStrength: {
      type: String,
      enum: ["general", "moderate", "limited"],
      required: true,
      default: "general",
    },
    nonDiagnosticDisclaimer: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true },
);

// Compound unique index to allow idempotent upserts
schema.index(
  { ingredientKey: 1, evidenceType: 1, sourceTitle: 1 },
  { unique: true },
);

export const IngredientEvidence = model("IngredientEvidence", schema);
export type IngredientEvidenceDoc = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
