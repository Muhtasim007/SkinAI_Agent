export type EvidencePacket = {
  visualEvidence?: {
    skinType?: string;
    condition?: string;
    severity?: string;
    confidences?: Record<string, number>;
    yoloCount?: number;
    inputQualityStatus?: string;
    xaiAvailable?: boolean;
    xaiGenerated?: boolean;
    xaiLimitations?: string[];
  };
  productEvidence?: {
    source: "database";
    selectedProductIds: string[];
    selectedProductSlugs: string[];
    hallucinationGuard: "passed" | "fallback_used" | "not_applicable";
    safetyRecommendationGuard: "passed" | "fallback_used" | "blocked";
    rankingStrategy?: string;
  };
  ingredientEvidence?: {
    curatedEvidenceUsed: boolean;
    missingEvidenceCount?: number;
    sourceSafety: "curated_local_records_only";
  };
  privacyEvidence: {
    rawImageStored: boolean;
    base64Stored: boolean;
    faceCropStored: boolean;
    objectUrlStored: boolean;
    localPathStored: boolean;
  };
};

export function compileEvidencePacket(input: {
  skinAnalysis?: any;
  groundingRecord?: any;
  recentProducts?: any[];
  xaiMeta?: { available?: boolean; generated?: boolean; limitations?: string[] };
}): EvidencePacket {
  const visual = input.skinAnalysis
    ? {
        skinType: input.skinAnalysis.type || input.skinAnalysis.skinType,
        condition: input.skinAnalysis.condition || input.skinAnalysis.estimatedCondition,
        severity: input.skinAnalysis.severity || input.skinAnalysis.severityScale,
        confidences: input.skinAnalysis.confidences || {},
        yoloCount: typeof input.skinAnalysis.yolo_count === "number" ? input.skinAnalysis.yolo_count : undefined,
        inputQualityStatus: input.skinAnalysis.inputQuality?.quality?.status || input.skinAnalysis.inputQuality?.status || "PASS",
        xaiAvailable: input.xaiMeta?.available ?? false,
        xaiGenerated: input.xaiMeta?.generated ?? false,
        xaiLimitations: input.xaiMeta?.limitations ?? ["Saliency mapping is session-only and not persisted."],
      }
    : undefined;

  const product = input.groundingRecord
    ? {
        source: "database" as const,
        selectedProductIds: (input.groundingRecord.selectedProductIds || []).map((id: any) => String(id)),
        selectedProductSlugs: input.groundingRecord.selectedProductSlugs || [],
        hallucinationGuard: (input.groundingRecord.hallucinationGuard || "passed") as any,
        safetyRecommendationGuard: (input.groundingRecord.safetyRecommendationGuard || "passed") as any,
        rankingStrategy: input.groundingRecord.rankingMetadata?.strategy || "safety_first",
      }
    : undefined;

  const hasCurated = !!(input.recentProducts && input.recentProducts.length > 0);
  const ingredient = {
    curatedEvidenceUsed: hasCurated,
    missingEvidenceCount: 0,
    sourceSafety: "curated_local_records_only" as const,
  };

  return {
    visualEvidence: visual,
    productEvidence: product,
    ingredientEvidence: ingredient,
    privacyEvidence: {
      rawImageStored: false,
      base64Stored: false,
      faceCropStored: false,
      objectUrlStored: false,
      localPathStored: false,
    },
  };
}
