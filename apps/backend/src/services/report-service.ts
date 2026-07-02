import { Types } from "mongoose";
import { SkinReport } from "../models/skin-report";
import { RecommendationGrounding } from "../models/recommendation-grounding";
import { Product } from "../models/product";
import type { UploadMetadataPayload } from "../types/journal";
import type { StoredSkinAnalysis } from "./skin-apis";
import { computeSafetyTriage } from "./safety-triage";
import { buildRoutinePolicy } from "./ingredient-policy";
import { buildReportHash } from "./report-hash";
import { FORBIDDEN_REPORT_FIELDS, stripForbiddenReportFields } from "./privacy";
import { latestRecommendationGrounding } from "./recommendation-grounding";
import { createActionTrace } from "./agent-trace-service";
import { createToolCallLog } from "./agent-tool-log-service";
import { getEvidenceForProduct } from "./ingredient-evidence-service";

export const MEDICAL_DISCLAIMER =
  "This report provides non-diagnostic skincare guidance and does not replace a dermatologist or licensed clinician.";

type CreateReportInput = {
  userId: string;
  conversationId?: string;
  messageId?: string;
  skinAnalysis?: StoredSkinAnalysis | null;
  uploadMetadata?: UploadMetadataPayload;
  inputQuality?: any;
  recommendationGroundingId?: string;
  selectedProductIds?: string[];
  selectedProductSlugs?: string[];
  userMessage?: string;
};

export async function createSkinReport(input: CreateReportInput) {
  const triage = computeSafetyTriage({
    analysis: input.skinAnalysis,
    userMessage: input.userMessage,
  });
  const routine = buildRoutinePolicy({
    triage,
    analysis: input.skinAnalysis,
  });

  // Determine report mode based on safety triage level and analysis completeness
  let reportMode: "standard_visual_support_report" | "uncertain_visual_support_report" | "high_risk_escalation_report" | "image_quality_retake_report" = "standard_visual_support_report";

  const qualityObj = input.inputQuality ?? (input.skinAnalysis as any)?.inputQuality;
  const isFailedQuality = qualityObj?.qualityStatus === "FAIL" || qualityObj?.quality?.status === "FAIL";
  const isUncertainAnalysis = !input.skinAnalysis ||
    triage.level === "UNCERTAIN" ||
    !input.skinAnalysis.severity ||
    !input.skinAnalysis.type ||
    !input.skinAnalysis.condition;

  if (triage.level === "HIGH_RISK") {
    reportMode = "high_risk_escalation_report";
  } else if (isFailedQuality) {
    reportMode = "image_quality_retake_report";
  } else if (isUncertainAnalysis) {
    reportMode = "uncertain_visual_support_report";
  }

  const explicitGrounding =
    input.recommendationGroundingId && Types.ObjectId.isValid(input.recommendationGroundingId)
      ? await RecommendationGrounding.findOne({
          _id: new Types.ObjectId(input.recommendationGroundingId),
          userId: input.userId,
        }).lean()
      : null;
  const latestGrounding = input.recommendationGroundingId
    ? null
    : await latestRecommendationGrounding(input.userId);
  const grounding = explicitGrounding ?? latestGrounding;

  const recommendationGroundingId =
    input.recommendationGroundingId ??
    (grounding?._id ? String(grounding._id) : undefined);

  const selectedProductIds =
    input.selectedProductIds ??
    (grounding?.selectedProductIds ?? []).map(String);
  const selectedProductSlugs =
    input.selectedProductSlugs ?? grounding?.selectedProductSlugs ?? [];
  const recommendationGroundingSummary = grounding
    ? {
        mode: grounding.mode,
        productSource: grounding.productSource,
        llmAttempted: grounding.llmAttempted,
        llmUsed: grounding.llmUsed,
        llmFailureReason: grounding.llmFailureReason,
        databaseUsed: grounding.databaseUsed,
        safetyPreFilterApplied: grounding.safetyPreFilterApplied,
        candidateProductCount: grounding.candidateProductCount,
        candidateProductIdsBeforeSafety: (grounding.candidateProductIdsBeforeSafety ?? []).map(String),
        candidateProductIdsAfterSafety: (grounding.candidateProductIdsAfterSafety ?? []).map(String),
        hallucinationGuard: grounding.hallucinationGuard,
        safetyRecommendationGuard: grounding.safetyRecommendationGuard,
        safetyRecommendationGuardReason:
          grounding.safetyRecommendationGuardReason,
        fallbackReason: grounding.fallbackReason,
        selectedProductIds: (grounding.selectedProductIds ?? []).map(String),
        selectedProductSlugs: grounding.selectedProductSlugs ?? [],
        excludedUnsafeProductIds: (grounding.excludedUnsafeProductIds ?? []).map(String),
        excludedUnsafeProductSlugs: grounding.excludedUnsafeProductSlugs ?? [],
        safetyRulesApplied: grounding.safetyRulesTriggered ?? [],
        recommendationProfile: grounding.recommendationProfile,
        rankingMetadata: grounding.rankingMetadata,
        personalizationUsed: grounding.personalizationUsed ?? false,
        preferenceSnapshot: grounding.preferenceSnapshot,
        personalizationExplanation: grounding.personalizationExplanation ?? [],
      }
    : undefined;
  const selectedProductEvidence = await buildSelectedProductEvidence({
    selectedProductIds,
    selectedProductSlugs,
    triageLevel: triage.level,
  });

  // ─── Collect Evidence Summary ───
  const productEvPromises = selectedProductEvidence.map(async (p) => {
    const ev = await getEvidenceForProduct({
      productId: p.productId,
      safetyTriage: triage.level,
      skinType: input.skinAnalysis?.type,
    });
    if (!ev) return null;
    return {
      productId: p.productId,
      productName: p.name,
      evidenceCount: ev.matchedEvidence.length,
      matchedIngredients: ev.matchedEvidence.map((record) => record.displayName),
      missingEvidenceIngredients: ev.missingEvidenceIngredients,
      cautionIngredients: ev.matchedEvidence
        .filter((record) => !record.triageCompatible)
        .map((record) => record.displayName),
      sourceTypes: Array.from(new Set(ev.matchedEvidence.map((record) => record.sourceType))),
      evidenceStrengths: Array.from(new Set(ev.matchedEvidence.map((record) => record.evidenceStrength))),
    };
  });
  const productEvResults = (await Promise.all(productEvPromises)).filter(Boolean);

  const matchedAllList = Array.from(new Set(productEvResults.flatMap((pe: any) => pe.matchedIngredients)));
  const evidenceSummary = {
    productEvidence: productEvResults,
    overallSummary: `Evidence records were retrieved from the curated SkinAgent evidence database. Selected products include evidence notes for: ${matchedAllList.join(", ") || "none"}. Missing evidence is disclosed where applicable.`,
    disclaimer: "This is non-diagnostic skincare information.",
  };

  const reportId = await generateReportId();
  const generatedAt = new Date();
  const rawInputQuality = input.inputQuality ?? (input.skinAnalysis as any)?.inputQuality;
  const inputQuality = sanitizeInputQuality(rawInputQuality);

  const safeReport = stripForbiddenReportFields({
    reportId,
    generatedAt: generatedAt.toISOString(),
    reportVersion: "1.0",
    uploadMetadata: normalizeUploadMetadata(input.uploadMetadata),
    inputQuality,
    skinAnalysisSummary: summarizeSkinAnalysis(input.skinAnalysis),
    safetyTriage: triage,
    recommendationGroundingId,
    recommendationGroundingSummary,
    selectedProductIds,
    selectedProductSlugs,
    routineGuidance: {
      morning: routine.morning,
      evening: routine.evening,
      useWithCaution: routine.useWithCaution,
      suggestedNextSteps: [
        ...routine.avoidForNow.map((x) => `Avoid for now: ${x}`),
        ...routine.notes,
      ],
    },
    uncertaintyAndExplainability: {
      explanation: [
        "The report uses privacy-safe skin-analysis summary fields and product database records.",
      ],
      uncertaintyNotes:
        triage.level === "UNCERTAIN"
          ? triage.reasons
          : ["Confidence depends on image quality and API availability."],
      modelLimitations: [
        "Image analysis is model-estimated and non-diagnostic.",
        "Product fit can vary by individual tolerance.",
      ],
    },
    privacy: {
      imageStored: false,
      storedFields: [
        "upload metadata",
        "skin-analysis summary",
        "safety triage",
        "routine guidance",
        "product IDs/slugs",
        "optional user-entered skincare preferences",
      ],
      forbiddenFieldsExcluded: FORBIDDEN_REPORT_FIELDS,
    },
    selectedProductEvidence,
    evidenceSummary,
    disclaimer: MEDICAL_DISCLAIMER,
    reportMode,
  });

  const reportHash = buildReportHash(safeReport);
  const report = await SkinReport.create({
    userId: input.userId,
    reportId,
    conversationId: toObjectId(input.conversationId),
    messageId: toObjectId(input.messageId),
    generatedAt,
    reportVersion: "1.0",
    uploadMetadata: normalizeUploadMetadata(input.uploadMetadata),
    inputQuality,
    skinAnalysisSummary: summarizeSkinAnalysis(input.skinAnalysis),
    safetyTriage: triage,
    recommendationGroundingId: toObjectId(recommendationGroundingId),
    recommendationGroundingSummary,
    reportMode,
    selectedProductIds: selectedProductIds
      .filter(Types.ObjectId.isValid)
      .map((id) => new Types.ObjectId(id)),
    selectedProductSlugs,
    selectedProductEvidence,
    evidenceSummary,
    routineGuidance: {
      morning: routine.morning,
      evening: routine.evening,
      useWithCaution: routine.useWithCaution,
      suggestedNextSteps: [
        ...routine.avoidForNow.map((x) => `Avoid for now: ${x}`),
        ...routine.notes,
      ],
    },
    uncertaintyAndExplainability: safeReport.uncertaintyAndExplainability,
    privacy: safeReport.privacy,
    disclaimer: MEDICAL_DISCLAIMER,
    reportHash,
    pdfGenerated: false,
    visualPipelineProvider: (input.skinAnalysis as any)?.provider,
    epistemicUncertainty: (input.skinAnalysis as any)?.evidential?.uncertainty,
    selectiveDeferral: (input.skinAnalysis as any)?.selectiveDeferral ? {
      shouldAbstain: (input.skinAnalysis as any).selectiveDeferral.shouldAbstain,
      reasonCodes: (input.skinAnalysis as any).selectiveDeferral.reasonCodes ?? [],
      recommendationPolicy: (input.skinAnalysis as any).selectiveDeferral.recommendationPolicy
    } : undefined,
    lesionCounts: (input.skinAnalysis as any)?.yolo_count !== undefined ? {
      total: (input.skinAnalysis as any).yolo_count
    } : undefined,
  });

  const trace = await createActionTrace({
    userId: input.userId,
    conversationId: input.conversationId,
    messageId: input.messageId,
    reportId,
    intent: "report_generation",
    tools: ["report_generate", "report_hash"],
    visualApis: ["skin_type", "skin_condition", "acne_severity"],
    productFiltersUsed: {},
    safetyRulesTriggered: triage.safetyRulesTriggered,
    finalStatus: "success",
    userSafeNotes: [`Generated report ${reportId}.`],
  });

  await createToolCallLog({
    userId: input.userId,
    conversationId: input.conversationId,
    messageId: input.messageId,
    actionTraceId: trace._id,
    toolName: "report_generate",
    toolCategory: "report",
    status: "success",
    inputSummary: {
      hasSkinAnalysis: Boolean(input.skinAnalysis),
      uploadMetadata: normalizeUploadMetadata(input.uploadMetadata),
    },
    outputSummary: { reportId, reportHash, imageStored: false },
  });

  return { report, actionTrace: trace };
}

export async function listReports(userId: string) {
  return SkinReport.find({ userId })
    .sort({ generatedAt: -1 })
    .limit(100)
    .select({
      reportId: 1,
      generatedAt: 1,
      reportHash: 1,
      skinAnalysisSummary: 1,
      safetyTriage: 1,
      recommendationGroundingSummary: 1,
      selectedProductIds: 1,
      selectedProductSlugs: 1,
      selectedProductEvidence: 1,
      uploadMetadata: 1,
      pdfGenerated: 1,
      createdAt: 1,
    })
    .lean();
}

export async function findReport(userId: string, reportId: string) {
  return SkinReport.findOne({ userId, reportId }).lean();
}

export async function markReportPdfGenerated(userId: string, reportId: string) {
  await SkinReport.updateOne(
    { userId, reportId },
    { $set: { pdfGenerated: true, pdfGeneratedAt: new Date() } },
  );
}

function summarizeSkinAnalysis(analysis?: StoredSkinAnalysis | null) {
  return {
    skinType: analysis?.type,
    skinTypeConfidence: analysis?.confidence?.type,
    estimatedCondition: analysis?.condition,
    conditionConfidence: analysis?.confidence?.condition,
    acneSeverity: analysis?.severity,
    severityConfidence: analysis?.confidence?.severity,
    yoloCount: analysis?.yolo_count,
    recommendationPolicy: analysis?.recommendation_policy,
    apiSourceStatus: {
      skinType: analysis?.apiSourceStatus?.skinType ?? "unknown",
      skinCondition: analysis?.apiSourceStatus?.skinCondition ?? "unknown",
      acneSeverity: analysis?.apiSourceStatus?.acneSeverity ?? "unknown",
    },
    visualFailureReasons: analysis?.visualFailureReasons,
    rawResponseShape: analysis?.rawResponseShape,
    routing: analysis?.routing,
  };
}

async function buildSelectedProductEvidence(input: {
  selectedProductIds: string[];
  selectedProductSlugs: string[];
  triageLevel: string;
}) {
  const or: Record<string, unknown>[] = [];
  const validIds = input.selectedProductIds.filter(Types.ObjectId.isValid);
  if (validIds.length) {
    or.push({ _id: { $in: validIds.map((id) => new Types.ObjectId(id)) } });
  }
  if (input.selectedProductSlugs.length) {
    or.push({ slug: { $in: input.selectedProductSlugs } });
  }
  if (!or.length) return [];

  const products = await Product.find({ $or: or })
    .select({
      _id: 1,
      name: 1,
      slug: 1,
      sellingPrice: 1,
      productCategory: 1,
      safetyProfile: 1,
    })
    .lean();

  const order = new Map<string, number>();
  [...input.selectedProductIds, ...input.selectedProductSlugs].forEach((key, index) => {
    order.set(key, index);
  });

  return products
    .sort((a, b) => {
      const aOrder = Math.min(
        order.get(String(a._id)) ?? Number.MAX_SAFE_INTEGER,
        a.slug ? order.get(a.slug) ?? Number.MAX_SAFE_INTEGER : Number.MAX_SAFE_INTEGER,
      );
      const bOrder = Math.min(
        order.get(String(b._id)) ?? Number.MAX_SAFE_INTEGER,
        b.slug ? order.get(b.slug) ?? Number.MAX_SAFE_INTEGER : Number.MAX_SAFE_INTEGER,
      );
      return aOrder - bOrder;
    })
    .map((product) => ({
      productId: String(product._id),
      slug: product.slug,
      name: product.name,
      category: product.productCategory,
      price: Number(product.sellingPrice ?? 0),
      whySelected: "Selected from the database-backed recommendation result.",
      safetyNote:
        input.triageLevel === "UNCERTAIN"
          ? "Conservative cleanser/moisturizer/sunscreen support only while the visual result is uncertain."
          : input.triageLevel === "HIGH_RISK"
            ? "Gentle support only; consultation-first guidance applies."
            : "Patch test first and introduce only one new product at a time.",
      addToCartStatus: "not_added",
    }));
}

function normalizeUploadMetadata(upload?: UploadMetadataPayload) {
  return {
    fileName: upload?.fileName,
    mimeType: upload?.mimeType,
    fileSize: upload?.fileSize,
    uploadTimestamp: upload?.uploadTimestamp
      ? new Date(upload.uploadTimestamp)
      : undefined,
    frontendStorageStatus: upload?.frontendStorageStatus ?? "unknown",
  };
}

async function generateReportId() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  for (let i = 0; i < 20; i++) {
    const candidate = `REP-${date}-${randomAlphaNum(6)}`;
    if (!(await SkinReport.exists({ reportId: candidate }))) return candidate;
  }
  return `REP-${date}-${Date.now().toString(36).toUpperCase()}`;
}

function randomAlphaNum(count: number) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: count }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

function toObjectId(value?: string | Types.ObjectId) {
  if (!value) return undefined;
  if (value instanceof Types.ObjectId) return value;
  return Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : undefined;
}

function optionalNumber(value: unknown): number | undefined {
  if (value === undefined || value === null) return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

export function sanitizeInputQuality(inputQuality: any) {
  if (!inputQuality) return undefined;

  const face = inputQuality.face || {};
  const quality = inputQuality.quality || {};

  const faceDetected = inputQuality.faceDetected !== undefined ? inputQuality.faceDetected : face.faceDetected;
  const faceCount = inputQuality.faceCount !== undefined ? inputQuality.faceCount : face.faceCount;
  const singleFace = inputQuality.singleFace !== undefined ? inputQuality.singleFace : face.singleFace;
  
  const qualityStatus = inputQuality.qualityStatus !== undefined ? inputQuality.qualityStatus : quality.status;
  const qualityScore = inputQuality.qualityScore !== undefined ? inputQuality.qualityScore : quality.score;
  const blurScore = inputQuality.blurScore !== undefined ? inputQuality.blurScore : quality.blurScore;
  const brightnessScore = inputQuality.brightnessScore !== undefined ? inputQuality.brightnessScore : quality.brightnessScore;
  const contrastScore = inputQuality.contrastScore !== undefined ? inputQuality.contrastScore : quality.contrastScore;
  const resolutionScore = inputQuality.resolutionScore !== undefined ? inputQuality.resolutionScore : quality.resolutionScore;
  const faceSizeRatio = inputQuality.faceSizeRatio !== undefined ? inputQuality.faceSizeRatio : (face.faceSizeRatio !== undefined ? face.faceSizeRatio : quality.faceSizeScore);
  const centerednessScore = inputQuality.centerednessScore !== undefined ? inputQuality.centerednessScore : (face.centerednessScore !== undefined ? face.centerednessScore : quality.centerednessScore);

  const warnings = inputQuality.warnings || quality.warnings || [];
  const failReasons = inputQuality.failReasons || quality.failReasons || [];
  const retakeAdvice = inputQuality.retakeAdvice || quality.retakeAdvice || [];

  return {
    faceDetected: faceDetected !== undefined ? Boolean(faceDetected) : undefined,
    faceCount: Number.isFinite(Number(faceCount)) ? Number(faceCount) : undefined,
    singleFace: singleFace !== undefined ? Boolean(singleFace) : undefined,
    qualityStatus: ["PASS", "WARNING", "FAIL"].includes(qualityStatus) ? qualityStatus : undefined,
    qualityScore: optionalNumber(qualityScore),
    blurScore: optionalNumber(blurScore),
    brightnessScore: optionalNumber(brightnessScore),
    contrastScore: optionalNumber(contrastScore),
    resolutionScore: optionalNumber(resolutionScore),
    faceSizeRatio: optionalNumber(faceSizeRatio),
    centerednessScore: optionalNumber(centerednessScore),
    warnings: Array.isArray(warnings) ? warnings.slice(0, 10) : [],
    failReasons: Array.isArray(failReasons) ? failReasons.slice(0, 10) : [],
    retakeAdvice: Array.isArray(retakeAdvice) ? retakeAdvice.slice(0, 10) : []
  };
}
