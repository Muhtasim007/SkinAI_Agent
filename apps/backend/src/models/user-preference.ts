import { Schema, model, InferSchemaType } from "mongoose";

const schema = new Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    skinSensitivity: {
      type: String,
      enum: ["low", "medium", "high", "unknown"],
      default: "unknown",
    },
    preferredTexture: {
      type: String,
      enum: ["gel", "cream", "lotion", "serum", "lightweight", "rich", "any", "no_preference"],
      default: "any",
    },
    avoidedIngredients: { type: [String], default: [] },
    avoidIngredients: { type: [String], default: [] },
    preferredIngredients: { type: [String], default: [] },
    budgetMin: { type: Number, min: 0 },
    budgetMax: { type: Number, min: 0 },
    fragrancePreference: {
      type: String,
      enum: ["fragrance_free", "light_fragrance", "light_fragrance_ok", "any", "no_preference"],
      default: "any",
    },
    routineComplexity: {
      type: String,
      enum: ["minimal", "standard", "advanced"],
      default: "standard",
    },
    sunscreenPreference: {
      type: String,
      enum: ["mineral", "chemical", "hybrid", "no_preference"],
      default: "no_preference",
    },
    knownIrritants: { type: [String], default: [] },
    preferredCategories: { type: [String], default: [] },
    blockedCategories: { type: [String], default: [] },
    lastUpdatedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true },
);

export const UserPreference = model("UserPreference", schema);
export type UserPreference = InferSchemaType<typeof schema>;
