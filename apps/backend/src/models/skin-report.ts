import { Schema, model, InferSchemaType, Types } from "mongoose";

export const SafetyTriageLevels = [
  "LOW_RISK",
  "MODERATE_RISK",
  "HIGH_RISK",
  "UNCERTAIN",
] as const;

export const ApiSourceStatusValues = [
  "success",
  "completed_uncertain",
  "failed",
  "timeout",
  "disabled",
  "unavailable",
  "not_called",
  "unknown",
] as const;

const schema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    reportId: { type: String, required: true, unique: true, index: true },
    conversationId: { type: Types.ObjectId, ref: "Conversation" },
    messageId: { type: Types.ObjectId, ref: "Message" },
    generatedAt: { type: Date, required: true, default: Date.now },
    reportVersion: { type: String, required: true, default: "1.0" },
    uploadMetadata: {
      fileName: String,
      mimeType: String,
      fileSize: Number,
      uploadTimestamp: Date,
      frontendStorageStatus: {
        type: String,
        enum: ["not_stored", "object_url_preview_only_revoked", "unknown"],
        default: "unknown",
      },
    },
    inputQuality: {
      faceDetected: Boolean,
      faceCount: Number,
      singleFace: Boolean,
      qualityStatus: { type: String, enum: ["PASS", "WARNING", "FAIL"] },
      qualityScore: Number,
      blurScore: Number,
      brightnessScore: Number,
      contrastScore: Number,
      resolutionScore: Number,
      faceSizeRatio: Number,
      centerednessScore: Number,
      warnings: { type: [String], default: [] },
      failReasons: { type: [String], default: [] },
      retakeAdvice: { type: [String], default: [] },
    },
    skinAnalysisSummary: {
      skinType: String,
      skinTypeConfidence: Number,
      estimatedCondition: String,
      conditionConfidence: Number,
      acneSeverity: String,
      severityConfidence: Number,
      yoloCount: Number,
      recommendationPolicy: String,
      apiSourceStatus: {
        skinType: { type: String, enum: ApiSourceStatusValues, default: "unknown" },
        skinCondition: {
          type: String,
          enum: ApiSourceStatusValues,
          default: "unknown",
        },
        acneSeverity: {
          type: String,
          enum: ApiSourceStatusValues,
          default: "unknown",
        },
      },
      visualFailureReasons: {
        skinType: String,
        skinCondition: String,
        acneSeverity: String,
      },
      rawResponseShape: {
        skinTypeKeys: { type: [String], default: undefined },
        skinConditionKeys: { type: [String], default: undefined },
        acneSeverityKeys: { type: [String], default: undefined },
      },
      routing: Schema.Types.Mixed,
    },
    safetyTriage: {
      level: { type: String, enum: SafetyTriageLevels, required: true },
      reasons: { type: [String], default: [] },
      consultationFirst: { type: Boolean, required: true, default: false },
      safetyRulesTriggered: { type: [String], default: [] },
    },
    recommendationGroundingId: {
      type: Types.ObjectId,
      ref: "RecommendationGrounding",
    },
    recommendationGroundingSummary: {
      mode: String,
      productSource: String,
      llmAttempted: Boolean,
      llmUsed: Boolean,
      llmFailureReason: String,
      databaseUsed: Boolean,
      safetyPreFilterApplied: Boolean,
      candidateProductCount: Number,
      candidateProductIdsBeforeSafety: { type: [String], default: [] },
      candidateProductIdsAfterSafety: { type: [String], default: [] },
      hallucinationGuard: String,
      safetyRecommendationGuard: String,
      safetyRecommendationGuardReason: String,
      fallbackReason: String,
      selectedProductIds: { type: [String], default: [] },
      selectedProductSlugs: { type: [String], default: [] },
      excludedUnsafeProductIds: { type: [Types.ObjectId], ref: "Product", default: [] },
      excludedUnsafeProductSlugs: { type: [String], default: [] },
      safetyRulesApplied: { type: [String], default: [] },
      recommendationProfile: Schema.Types.Mixed,
      rankingMetadata: Schema.Types.Mixed,
      personalizationUsed: Boolean,
      preferenceSnapshot: Schema.Types.Mixed,
      personalizationExplanation: { type: [String], default: [] },
    },
    selectedProductIds: { type: [Types.ObjectId], ref: "Product", default: [] },
    selectedProductSlugs: { type: [String], default: [] },
    selectedProductEvidence: {
      type: [
        {
          productId: String,
          slug: String,
          name: String,
          category: String,
          price: Number,
          whySelected: String,
          safetyNote: String,
          addToCartStatus: String,
        },
      ],
      default: [],
    },
    routineGuidance: {
      morning: { type: [String], default: [] },
      evening: { type: [String], default: [] },
      useWithCaution: { type: [String], default: [] },
      suggestedNextSteps: { type: [String], default: [] },
    },
    uncertaintyAndExplainability: {
      explanation: { type: [String], default: [] },
      uncertaintyNotes: { type: [String], default: [] },
      modelLimitations: { type: [String], default: [] },
    },
    evidenceSummary: {
      productEvidence: {
        type: [
          {
            productId: String,
            productName: String,
            evidenceCount: Number,
            matchedIngredients: { type: [String], default: [] },
            missingEvidenceIngredients: { type: [String], default: [] },
            cautionIngredients: { type: [String], default: [] },
            sourceTypes: { type: [String], default: [] },
            evidenceStrengths: { type: [String], default: [] },
          },
        ],
        default: [],
      },
      overallSummary: String,
      disclaimer: String,
    },
    privacy: {
      imageStored: { type: Boolean, required: true, default: false },
      storedFields: { type: [String], default: [] },
      forbiddenFieldsExcluded: { type: [String], default: [] },
    },
    visualPipelineProvider: String,
    epistemicUncertainty: Number,
    selectiveDeferral: {
      shouldAbstain: Boolean,
      reasonCodes: { type: [String], default: [] },
      recommendationPolicy: String,
    },
    lesionCounts: {
      comedones: Number,
      papules: Number,
      pustules: Number,
      nodules: Number,
      total: Number,
    },
    disclaimer: { type: String, required: true },
    reportHash: { type: String, required: true, index: true },
    pdfGenerated: { type: Boolean, required: true, default: false },
    pdfGeneratedAt: Date,
    reportMode: { type: String, enum: ["standard_visual_support_report", "uncertain_visual_support_report", "high_risk_escalation_report", "image_quality_retake_report"] },
  },
  { timestamps: true },
);

schema.index({ userId: 1, generatedAt: -1 });

export const SkinReport = model("SkinReport", schema);
export type SkinReport = InferSchemaType<typeof schema> & {
  _id: Types.ObjectId;
};
