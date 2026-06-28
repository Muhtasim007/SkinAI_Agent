import { Hono } from "hono";
import { z } from "zod";
import { Message } from "../models/message";
import {
  createSkinReport,
  findReport,
  listReports,
  markReportPdfGenerated,
} from "../services/report-service";
import {
  generateSkinReportDebugPdf,
  generateSkinReportPdf,
} from "../services/pdf-report-service";
import { toErrorResponse } from "../services/errors";
import type { StoredSkinAnalysis } from "../services/skin-apis";
import { createAuditLog } from "../services/audit-log-service";

export const reportRoutes = new Hono();

const uploadMetadataSchema = z.object({
  fileName: z.string().optional(),
  mimeType: z.string().optional(),
  fileSize: z.number().optional(),
  uploadTimestamp: z.string().optional(),
  frontendStorageStatus: z
    .enum(["not_stored", "object_url_preview_only_revoked", "unknown"])
    .default("unknown"),
});

const createReportSchema = z.object({
  conversationId: z.string().optional(),
  messageId: z.string().optional(),
  skinAnalysis: z.unknown().optional(),
  uploadMetadata: uploadMetadataSchema.optional(),
  inputQuality: z.unknown().optional(),
  recommendationGroundingId: z.string().optional(),
  selectedProductIds: z.array(z.string()).optional(),
  selectedProductSlugs: z.array(z.string()).optional(),
  userMessage: z.string().optional(),
});

reportRoutes.post("/reports", async (c) => {
  try {
    const { userId } = c.get("auth");
    const body = createReportSchema.parse(await c.req.json().catch(() => ({})));
    const skinAnalysis =
      (body.skinAnalysis as StoredSkinAnalysis | undefined) ??
      (await latestSkinAnalysis(userId, body.conversationId));
    const result = await createSkinReport({
      userId,
      conversationId: body.conversationId,
      messageId: body.messageId,
      skinAnalysis,
      uploadMetadata:
        body.uploadMetadata ??
        ((skinAnalysis as any)?.uploadMetadata),
      inputQuality:
        body.inputQuality ??
        ((skinAnalysis as any)?.inputQuality),
      recommendationGroundingId: body.recommendationGroundingId,
      selectedProductIds: body.selectedProductIds,
      selectedProductSlugs: body.selectedProductSlugs,
      userMessage: body.userMessage,
    });

    return c.json({
      ok: true,
      report: serializeReport(result.report),
      actionTrace: result.actionTrace,
      pdfUrl: `/api/reports/${result.report.reportId}/pdf`,
    });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

reportRoutes.get("/reports", async (c) => {
  const { userId } = c.get("auth");
  const reports = await listReports(userId);
  return c.json({ ok: true, reports: reports.map(serializeReportSummary) });
});

reportRoutes.get("/reports/compare", async (c) => {
  const { userId } = c.get("auth");
  const leftReportId = c.req.query("leftReportId");
  const rightReportId = c.req.query("rightReportId");
  if (!leftReportId || !rightReportId) {
    return c.json({ ok: false, error: "missing_report_ids" }, 400);
  }
  const [left, right] = await Promise.all([
    findReport(userId, leftReportId),
    findReport(userId, rightReportId),
  ]);
  if (!left || !right) return c.json({ ok: false, error: "report_not_found" }, 404);
  return c.json({
    ok: true,
    comparison: {
      note: "Model-estimated comparison. Differences may reflect lighting, angle, image quality, or model uncertainty.",
      left: summarizeReportForComparison(left),
      right: summarizeReportForComparison(right),
    },
  });
});

reportRoutes.get("/reports/trends", async (c) => {
  const { userId } = c.get("auth");
  const reports = await listReports(userId);
  const latest = reports.slice(0, 5).map(summarizeReportForComparison);
  return c.json({
    ok: true,
    trends: {
      note: "Model-estimated trend summary. Differences may reflect lighting, angle, image quality, or model uncertainty.",
      reports: latest,
      safetyLevels: latest.map((report) => ({
        reportId: report.reportId,
        generatedAt: report.generatedAt,
        safetyTriage: report.safetyTriage,
      })),
      conditions: latest.map((report) => ({
        reportId: report.reportId,
        generatedAt: report.generatedAt,
        condition: report.condition,
      })),
      severities: latest.map((report) => ({
        reportId: report.reportId,
        generatedAt: report.generatedAt,
        severity: report.severity,
        yoloCount: report.yoloCount,
      })),
    },
  });
});

reportRoutes.get("/reports/:reportId", async (c) => {
  const { userId } = c.get("auth");
  const report = await findReport(userId, c.req.param("reportId"));
  if (!report) return c.json({ ok: false, error: "report_not_found" }, 404);
  await createAuditLog({ userId, eventType: "REPORT_VIEWED", c, metadata: { reportId: report.reportId } });
  return c.json({ ok: true, report: serializeReport(report) });
});

reportRoutes.get("/reports/:reportId/pdf", async (c) => {
  const { userId } = c.get("auth");
  const reportId = c.req.param("reportId");
  const report = await findReport(userId, reportId);
  if (!report) return c.json({ ok: false, error: "report_not_found" }, 404);
  const pdf =
    c.req.query("debug") === "true"
      ? generateSkinReportDebugPdf(report)
      : generateSkinReportPdf(report);
  await markReportPdfGenerated(userId, reportId);
  await createAuditLog({ userId, eventType: "REPORT_DOWNLOADED", c, metadata: { reportId } });
  return new Response(new Blob([pdf as BlobPart], { type: "application/pdf" }), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="skin-analysis-report-${reportId}.pdf"`,
    },
  });
});

async function latestSkinAnalysis(userId: string, conversationId?: string) {
  const filter: Record<string, unknown> = {
    userId,
    role: "tool",
    toolName: "skin_analysis",
  };
  if (conversationId) filter.conversationId = conversationId;
  const latest = await Message.findOne(filter)
    .sort({ createdAt: -1 })
    .select({ toolResult: 1 })
    .lean();
  return latest?.toolResult as StoredSkinAnalysis | undefined;
}

function serializeReportSummary(report: any) {
  return {
    id: String(report._id),
    reportId: report.reportId,
    generatedAt: report.generatedAt,
    reportHash: report.reportHash,
    skinAnalysisSummary: report.skinAnalysisSummary,
    safetyTriage: report.safetyTriage,
    uploadMetadata: report.uploadMetadata,
    inputQuality: report.inputQuality,
    recommendationGroundingSummary: report.recommendationGroundingSummary,
    selectedProductIds: (report.selectedProductIds ?? []).map(String),
    selectedProductSlugs: report.selectedProductSlugs ?? [],
    selectedProductEvidence: report.selectedProductEvidence ?? [],
    pdfGenerated: report.pdfGenerated,
    pdfUrl: `/api/reports/${report.reportId}/pdf`,
    createdAt: report.createdAt,
  };
}

function serializeReport(report: any) {
  return {
    ...serializeReportSummary(report),
    conversationId: report.conversationId ? String(report.conversationId) : undefined,
    messageId: report.messageId ? String(report.messageId) : undefined,
    reportVersion: report.reportVersion,
    uploadMetadata: report.uploadMetadata,
    recommendationGroundingId: report.recommendationGroundingId
      ? String(report.recommendationGroundingId)
      : undefined,
    recommendationGroundingSummary: report.recommendationGroundingSummary,
    routineGuidance: report.routineGuidance,
    uncertaintyAndExplainability: report.uncertaintyAndExplainability,
    privacy: report.privacy,
    disclaimer: report.disclaimer,
    pdfGeneratedAt: report.pdfGeneratedAt,
    updatedAt: report.updatedAt,
  };
}

function summarizeReportForComparison(report: any) {
  return {
    reportId: report.reportId,
    generatedAt: report.generatedAt,
    imageFileName: report.uploadMetadata?.fileName,
    skinType: report.skinAnalysisSummary?.skinType,
    condition: report.skinAnalysisSummary?.estimatedCondition,
    severity: report.skinAnalysisSummary?.acneSeverity,
    yoloCount: report.skinAnalysisSummary?.yoloCount,
    safetyTriage: report.safetyTriage?.level,
    recommendationProfile:
      report.recommendationGroundingSummary?.recommendationProfile?.explanation,
    products: (report.selectedProductEvidence ?? []).map((product: any) => ({
      productId: product.productId,
      slug: product.slug,
      name: product.name,
      category: product.category,
    })),
  };
}
