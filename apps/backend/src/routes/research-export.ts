import { Hono } from "hono";
import { createHash } from "crypto";
import { SkinReport } from "../models/skin-report";
import { RecommendationGrounding } from "../models/recommendation-grounding";
import { Feedback } from "../models/feedback";
import { AgentActionTrace } from "../models/agent-action-trace";

export const researchExportRoutes = new Hono();

researchExportRoutes.get("/research/export/reports.csv", async (c) => csvResponse("reports.csv", await reportsCsv()));
researchExportRoutes.get("/research/export/recommendations.csv", async (c) => csvResponse("recommendations.csv", await recommendationsCsv()));
researchExportRoutes.get("/research/export/feedback.csv", async (c) => csvResponse("feedback.csv", await feedbackCsv()));
researchExportRoutes.get("/research/export/agent-runs.csv", async (c) => csvResponse("agent-runs.csv", await agentRunsCsv()));
researchExportRoutes.get("/research/export/all.zip", async (c) => {
  const bundle = {
    generatedAt: new Date().toISOString(),
    note: "Anonymized export bundle. Raw images, personal identifiers, API keys, hidden prompts, object URLs, face crops, and local paths are excluded.",
    files: {
      "reports.csv": await reportsCsv(),
      "recommendations.csv": await recommendationsCsv(),
      "feedback.csv": await feedbackCsv(),
      "agent-runs.csv": await agentRunsCsv(),
    },
  };
  return new Response(JSON.stringify(bundle, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="skinagent-research-export.json"`,
    },
  });
});

async function reportsCsv() {
  const reports = await SkinReport.find().sort({ generatedAt: -1 }).lean();
  return toCsv(
    [
      "anonymizedUserId",
      "reportId",
      "generatedAt",
      "condition",
      "severity",
      "safetyTriage",
      "qualityStatus",
      "qualityScore",
      "yoloCount",
      "llmUsed",
      "fallbackReason",
      "hallucinationGuard",
      "safetyGuard",
      "candidateCount",
      "selectedProductCount",
    ],
    reports.map((r) => [
      anon(r.userId),
      r.reportId,
      r.generatedAt,
      r.skinAnalysisSummary?.estimatedCondition,
      r.skinAnalysisSummary?.acneSeverity,
      r.safetyTriage?.level,
      r.inputQuality?.qualityStatus,
      r.inputQuality?.qualityScore,
      r.skinAnalysisSummary?.yoloCount,
      r.recommendationGroundingSummary?.llmUsed,
      categorizeFallback(r.recommendationGroundingSummary?.fallbackReason),
      r.recommendationGroundingSummary?.hallucinationGuard,
      r.recommendationGroundingSummary?.safetyRecommendationGuard,
      r.recommendationGroundingSummary?.candidateProductCount,
      r.selectedProductEvidence?.length ?? 0,
    ]),
  );
}

async function recommendationsCsv() {
  const rows = await RecommendationGrounding.find().sort({ createdAt: -1 }).lean();
  return toCsv(
    ["anonymizedUserId", "createdAt", "mode", "llmUsed", "fallbackReason", "hallucinationGuard", "safetyGuard", "candidateCount", "selectedProductCount"],
    rows.map((r) => [
      anon(r.userId),
      r.createdAt,
      r.mode,
      r.llmUsed,
      categorizeFallback(r.fallbackReason),
      r.hallucinationGuard,
      r.safetyRecommendationGuard,
      r.candidateProductCount,
      r.selectedProductIds?.length ?? 0,
    ]),
  );
}

async function feedbackCsv() {
  const rows = await Feedback.find().sort({ createdAt: -1 }).lean();
  return toCsv(
    ["anonymizedUserId", "createdAt", "targetType", "reportId", "rating", "helpful", "clarity", "safetyConcern", "irritationReported"],
    rows.map((f) => [
      anon(f.userId),
      f.createdAt,
      f.targetType,
      f.reportId,
      f.rating,
      f.helpful,
      f.clarity,
      f.safetyConcern,
      f.irritationReported,
    ]),
  );
}

async function agentRunsCsv() {
  const rows = await AgentActionTrace.find().sort({ createdAt: -1 }).lean();
  return toCsv(
    ["anonymizedUserId", "createdAt", "intent", "finalStatus", "tools", "safetyRulesTriggered"],
    rows.map((run) => [
      anon(run.userId),
      run.createdAt,
      run.intent,
      run.finalStatus,
      (run.tools ?? []).join("|"),
      (run.safetyRulesTriggered ?? []).join("|"),
    ]),
  );
}

function csvResponse(filename: string, content: string) {
  return new Response(content, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

function toCsv(headers: string[], rows: unknown[][]) {
  return [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
}

function csvCell(value: unknown) {
  const text = value === undefined || value === null ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function anon(userId: unknown) {
  return createHash("sha256").update(String(userId ?? "")).digest("hex").slice(0, 16);
}

function categorizeFallback(value: unknown) {
  const text = String(value ?? "");
  if (!text) return "";
  if (/missing|key|api/i.test(text)) return "runtime_unavailable";
  if (/safety|high|uncertain/i.test(text)) return "safety_policy";
  if (/invalid|selection/i.test(text)) return "invalid_selection";
  return "other";
}
