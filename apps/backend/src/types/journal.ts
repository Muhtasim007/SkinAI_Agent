export const DEMO_USER_ID = "demo-user";

export type SafetyTriageLevel =
  | "LOW_RISK"
  | "MODERATE_RISK"
  | "HIGH_RISK"
  | "UNCERTAIN";

export type ApiSourceStatus = "success" | "failed" | "not_called" | "unknown";

export type RecommendationGroundingPayload = {
  mode: "llm_grounded" | "rule_based_fallback";
  productSource: "database" | "mock_catalog";
  llmAttempted: boolean;
  llmUsed: boolean;
  llmFailureReason?: string;
  databaseUsed: boolean;
  candidateProductCount: number;
  safetyPreFilterApplied: boolean;
  candidateProductIdsBeforeSafety: string[];
  candidateProductIdsAfterSafety: string[];
  candidateProductIds: string[];
  selectedProductIds: string[];
  selectedProductSlugs: string[];
  invalidProductSelections: string[];
  hallucinationGuard: "passed" | "fallback_used" | "not_applicable";
  safetyRecommendationGuard: "passed" | "fallback_used" | "blocked";
  safetyRecommendationGuardReason?: string;
  excludedUnsafeProductIds: string[];
  excludedUnsafeProductSlugs: string[];
  safetyRulesTriggered: string[];
  fallbackReason?: string;
  recommendationProfile?: {
    condition: string;
    skinType?: string;
    severity?: string;
    safetyTriage: string;
    coreCategories: string[];
    optionalCategories: string[];
    preferredConcerns: string[];
    excludedConcerns: string[];
    allowedSafetyProfiles: string[];
    excludedKeywords: string[];
    maxProducts: number;
    explanation: string;
  };
  rankingMetadata?: {
    strategy: "condition_aware_safety_first_diversity_ranking";
    categoryQuotaApplied: boolean;
    noveltyPenaltyApplied: boolean;
    recentlyRecommendedProductIds: string[];
    categorySlots: Record<string, string | null>;
  };
  personalizationUsed?: boolean;
  preferenceSnapshot?: {
    skinSensitivity?: string;
    preferredTexture?: string;
    avoidedIngredients?: string[];
    preferredIngredients?: string[];
    budgetMin?: number;
    budgetMax?: number;
    fragrancePreference?: string;
    routineComplexity?: string;
    sunscreenPreference?: string;
    knownIrritants?: string[];
  };
  personalizationExplanation?: string[];
};

export type AgentActionTracePayload = {
  intent:
    | "skin_based_product_recommendation"
    | "product_search"
    | "product_comparison"
    | "review_summary"
    | "cart_action"
    | "checkout_action"
    | "order_tracking"
    | "report_generation"
    | "unknown";
  tools: string[];
  visualApis: string[];
  productFiltersUsed: Record<string, unknown>;
  safetyRulesTriggered: string[];
  finalStatus: "success" | "fallback" | "blocked" | "error";
  userSafeNotes: string[];
};

export type UploadMetadataPayload = {
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  uploadTimestamp?: string;
  frontendStorageStatus:
    | "not_stored"
    | "object_url_preview_only_revoked"
    | "unknown";
};

export type RoutinePolicyResult = {
  morning: string[];
  evening: string[];
  useWithCaution: string[];
  avoidForNow: string[];
  notes: string[];
};
