import { Types } from "mongoose";
import { RecommendationGrounding } from "../models/recommendation-grounding";
import type { RecommendationGroundingPayload } from "../types/journal";

type CreateGroundingInput = RecommendationGroundingPayload & {
  userId: string;
  conversationId?: string | Types.ObjectId;
  messageId?: string | Types.ObjectId;
  reportId?: string;
};

export async function createRecommendationGroundingRecord(
  input: CreateGroundingInput,
) {
  return RecommendationGrounding.create({
    userId: input.userId,
    conversationId: toObjectId(input.conversationId),
    messageId: toObjectId(input.messageId),
    reportId: input.reportId,
    mode: input.mode,
    productSource: input.productSource,
    llmAttempted: input.llmAttempted,
    llmUsed: input.llmUsed,
    llmFailureReason: input.llmFailureReason,
    databaseUsed: input.databaseUsed,
    safetyPreFilterApplied: input.safetyPreFilterApplied,
    candidateProductIdsBeforeSafety: input.candidateProductIdsBeforeSafety
      .filter(Types.ObjectId.isValid)
      .map((id) => new Types.ObjectId(id)),
    candidateProductIdsAfterSafety: input.candidateProductIdsAfterSafety
      .filter(Types.ObjectId.isValid)
      .map((id) => new Types.ObjectId(id)),
    candidateProductIds: input.candidateProductIds
      .filter(Types.ObjectId.isValid)
      .map((id) => new Types.ObjectId(id)),
    candidateProductCount: input.candidateProductCount,
    selectedProductIds: input.selectedProductIds
      .filter(Types.ObjectId.isValid)
      .map((id) => new Types.ObjectId(id)),
    selectedProductSlugs: input.selectedProductSlugs,
    invalidProductSelections: input.invalidProductSelections,
    hallucinationGuard: input.hallucinationGuard,
    safetyRecommendationGuard: input.safetyRecommendationGuard,
    safetyRecommendationGuardReason: input.safetyRecommendationGuardReason,
    excludedUnsafeProductIds: input.excludedUnsafeProductIds
      .filter(Types.ObjectId.isValid)
      .map((id) => new Types.ObjectId(id)),
    excludedUnsafeProductSlugs: input.excludedUnsafeProductSlugs,
    safetyRulesTriggered: input.safetyRulesTriggered,
    fallbackReason: input.fallbackReason,
    recommendationProfile: input.recommendationProfile,
    rankingMetadata: input.rankingMetadata,
    personalizationUsed: Boolean(input.personalizationUsed),
    preferenceSnapshot: input.preferenceSnapshot,
    personalizationExplanation: input.personalizationExplanation ?? [],
  });
}

export async function latestRecommendationGrounding(
  userId: string,
  conversationId?: string | Types.ObjectId,
) {
  const query: Record<string, unknown> = { userId };
  const scopedConversationId = toObjectId(conversationId);
  if (scopedConversationId) query.conversationId = scopedConversationId;

  return RecommendationGrounding.findOne(query)
    .sort({ createdAt: -1 })
    .lean();
}

export function serializeRecommendationGrounding(grounding: any) {
  if (!grounding) return null;
  return {
    id: String(grounding._id),
    conversationId: grounding.conversationId ? String(grounding.conversationId) : undefined,
    messageId: grounding.messageId ? String(grounding.messageId) : undefined,
    reportId: grounding.reportId,
    mode: grounding.mode,
    productSource: grounding.productSource,
    llmAttempted: grounding.llmAttempted,
    llmUsed: grounding.llmUsed,
    llmFailureReason: grounding.llmFailureReason,
    databaseUsed: grounding.databaseUsed,
    safetyPreFilterApplied: grounding.safetyPreFilterApplied,
    candidateProductIdsBeforeSafety: (grounding.candidateProductIdsBeforeSafety ?? []).map(String),
    candidateProductIdsAfterSafety: (grounding.candidateProductIdsAfterSafety ?? []).map(String),
    candidateProductIds: (grounding.candidateProductIds ?? []).map(String),
    candidateProductCount: grounding.candidateProductCount,
    selectedProductIds: (grounding.selectedProductIds ?? []).map(String),
    selectedProductSlugs: grounding.selectedProductSlugs ?? [],
    invalidProductSelections: grounding.invalidProductSelections ?? [],
    hallucinationGuard: grounding.hallucinationGuard,
    safetyRecommendationGuard: grounding.safetyRecommendationGuard,
    safetyRecommendationGuardReason: grounding.safetyRecommendationGuardReason,
    excludedUnsafeProductIds: (grounding.excludedUnsafeProductIds ?? []).map(String),
    excludedUnsafeProductSlugs: grounding.excludedUnsafeProductSlugs ?? [],
    safetyRulesTriggered: grounding.safetyRulesTriggered ?? [],
    fallbackReason: grounding.fallbackReason,
    recommendationProfile: grounding.recommendationProfile,
    rankingMetadata: grounding.rankingMetadata,
    personalizationUsed: grounding.personalizationUsed ?? false,
    preferenceSnapshot: grounding.preferenceSnapshot,
    personalizationExplanation: grounding.personalizationExplanation ?? [],
    createdAt: grounding.createdAt,
    updatedAt: grounding.updatedAt,
  };
}

export async function recentRecommendedProductIds(userId: string, limit = 5) {
  const records = await RecommendationGrounding.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select({ selectedProductIds: 1 })
    .lean();
  return records.flatMap((record) => (record.selectedProductIds ?? []).map(String));
}

function toObjectId(value?: string | Types.ObjectId) {
  if (!value) return undefined;
  if (value instanceof Types.ObjectId) return value;
  return Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : undefined;
}
