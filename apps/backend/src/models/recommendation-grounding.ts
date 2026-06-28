import { Schema, model, InferSchemaType, Types } from "mongoose";

const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    conversationId: { type: Types.ObjectId, ref: "Conversation" },
    messageId: { type: Types.ObjectId, ref: "Message" },
    reportId: { type: String, index: true },
    mode: {
      type: String,
      enum: ["llm_grounded", "rule_based_fallback"],
      required: true,
    },
    productSource: {
      type: String,
      enum: ["database", "mock_catalog"],
      required: true,
      default: "database",
    },
    llmAttempted: { type: Boolean, required: true, default: false },
    llmUsed: { type: Boolean, required: true, default: false },
    llmFailureReason: { type: String, trim: true },
    databaseUsed: { type: Boolean, required: true, default: true },
    safetyPreFilterApplied: { type: Boolean, required: true, default: false },
    candidateProductIdsBeforeSafety: { type: [Types.ObjectId], ref: "Product", default: [] },
    candidateProductIdsAfterSafety: { type: [Types.ObjectId], ref: "Product", default: [] },
    candidateProductIds: { type: [Types.ObjectId], ref: "Product", default: [] },
    candidateProductCount: { type: Number, required: true, min: 0 },
    selectedProductIds: { type: [Types.ObjectId], ref: "Product", default: [] },
    selectedProductSlugs: { type: [String], default: [] },
    invalidProductSelections: { type: [String], default: [] },
    hallucinationGuard: {
      type: String,
      enum: ["passed", "fallback_used", "not_applicable"],
      required: true,
    },
    safetyRecommendationGuard: {
      type: String,
      enum: ["passed", "fallback_used", "blocked"],
      required: true,
      default: "passed",
    },
    safetyRecommendationGuardReason: { type: String, trim: true },
    excludedUnsafeProductIds: {
      type: [Types.ObjectId],
      ref: "Product",
      default: [],
    },
    excludedUnsafeProductSlugs: { type: [String], default: [] },
    safetyRulesTriggered: { type: [String], default: [] },
    fallbackReason: { type: String, trim: true },
    recommendationProfile: {
      condition: String,
      skinType: String,
      severity: String,
      safetyTriage: String,
      coreCategories: { type: [String], default: [] },
      optionalCategories: { type: [String], default: [] },
      preferredConcerns: { type: [String], default: [] },
      excludedConcerns: { type: [String], default: [] },
      allowedSafetyProfiles: { type: [String], default: [] },
      excludedKeywords: { type: [String], default: [] },
      maxProducts: Number,
      explanation: String,
    },
    rankingMetadata: {
      strategy: String,
      categoryQuotaApplied: Boolean,
      noveltyPenaltyApplied: Boolean,
      recentlyRecommendedProductIds: { type: [String], default: [] },
      categorySlots: { type: Schema.Types.Mixed, default: {} },
    },
    personalizationUsed: { type: Boolean, required: true, default: false },
    preferenceSnapshot: { type: Schema.Types.Mixed, default: undefined },
    personalizationExplanation: { type: [String], default: [] },
  },
  { timestamps: true },
);

schema.index({ userId: 1, createdAt: -1 });

export const RecommendationGrounding = model("RecommendationGrounding", schema);
export type RecommendationGrounding = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
