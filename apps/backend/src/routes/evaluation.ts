import { Hono } from "hono";
import { z } from "zod";
import { AgentActionTrace } from "../models/agent-action-trace";
import { AgentToolCall } from "../models/agent-tool-call";
import { EvaluationLog } from "../models/evaluation-log";
import { Order } from "../models/order";
import { Product } from "../models/product";
import { RecommendationGrounding } from "../models/recommendation-grounding";
import { SkinReport } from "../models/skin-report";
import { User } from "../models/user";
import { AuditLog } from "../models/audit-log";
import { AgentRun } from "../models/agent-run";
import { HumanReviewCase } from "../models/human-review-case";
import { sanitizeForPersistence } from "../services/privacy";
import { runFullAblationTestSuite } from "../services/evaluation-runner";

export const evaluationRoutes = new Hono();

const evaluationLogSchema = z.object({
  scenario: z.string().min(1).max(200),
  feature: z.string().min(1).max(100),
  status: z.enum(["pass", "fail", "blocked", "not_run"]),
  notes: z.string().max(4000).optional(),
  metadata: z.record(z.unknown()).optional(),
});

evaluationRoutes.get("/agent-ops", async (c) => c.json(await buildAgentOpsPayload(c)));

evaluationRoutes.get("/evaluation/logs", async (c) => c.json(await buildAgentOpsPayload(c)));

evaluationRoutes.post("/evaluation/logs", async (c) => {
  const auth = c.get("auth");
  const body = evaluationLogSchema.parse(await c.req.json().catch(() => ({})));
  const log = await EvaluationLog.create({
    userId: auth.userId,
    scenario: body.scenario,
    feature: body.feature,
    status: body.status,
    notes: body.notes,
    metadata: sanitizeForPersistence(body.metadata ?? {}),
  });
  return c.json({ ok: true, evaluationLog: serializeEvaluationLog(log, auth.role) }, 201);
});

evaluationRoutes.post("/evaluation/run-ablation", async (c) => {
  const auth = c.get("auth");
  const results = await runFullAblationTestSuite(auth.userId || "system_eval");
  return c.json({ ok: true, results });
});

async function buildAgentOpsPayload(c: any) {
  const auth = c.get("auth");
  const [
    totalUsers,
    catalogCount,
    totalReports,
    totalRecommendations,
    llmUsedCount,
    fallbackCount,
    hallucinationPassed,
    safetyPassed,
    safetyFallback,
    safetyBlocked,
    totalOrders,
    addToCartCount,
    highRiskCount,
    uncertainCount,
    recentRuns,
    recentGroundings,
    recentLogs,
    allQualityLogs,
    // Orchestrator Specific Metrics
    totalAgentRuns,
    totalHumanOpen,
    totalHumanReviewed,
    totalHumanDismissed,
  ] = await Promise.all([
    User.countDocuments({ accountStatus: { $ne: "disabled" } }),
    Product.countDocuments({ status: true }),
    SkinReport.countDocuments({}),
    RecommendationGrounding.countDocuments({}),
    RecommendationGrounding.countDocuments({ llmUsed: true }),
    RecommendationGrounding.countDocuments({ mode: "rule_based_fallback" }),
    RecommendationGrounding.countDocuments({ hallucinationGuard: "passed" }),
    RecommendationGrounding.countDocuments({ safetyRecommendationGuard: "passed" }),
    RecommendationGrounding.countDocuments({ safetyRecommendationGuard: "fallback_used" }),
    RecommendationGrounding.countDocuments({ safetyRecommendationGuard: "blocked" }),
    Order.countDocuments({}),
    AgentToolCall.countDocuments({ toolName: "cart_add_item" }),
    SkinReport.countDocuments({ "safetyTriage.level": "HIGH_RISK" }),
    SkinReport.countDocuments({ "safetyTriage.level": "UNCERTAIN" }),
    AgentActionTrace.find({}).sort({ createdAt: -1 }).limit(10).lean(),
    RecommendationGrounding.find({}).sort({ createdAt: -1 }).limit(10).lean(),
    EvaluationLog.find({}).sort({ createdAt: -1 }).limit(20).lean(),
    AuditLog.find({
      eventType: {
        $in: ["FACE_GATEKEEPER_PASS", "FACE_GATEKEEPER_WARNING", "FACE_GATEKEEPER_FAIL"],
      },
    }).lean(),
    AgentRun.countDocuments({}),
    HumanReviewCase.countDocuments({ status: "open" }),
    HumanReviewCase.countDocuments({ status: "reviewed" }),
    HumanReviewCase.countDocuments({ status: "dismissed" }),
  ]);

  // Aggregate intent distribution
  const intentStats = await AgentRun.aggregate([
    { $group: { _id: "$intent", count: { $sum: 1 } } }
  ]);
  const intentDistribution: Record<string, number> = {};
  for (const item of intentStats) {
    if (item._id) intentDistribution[item._id] = item.count;
  }

  // Aggregate safety signal distribution
  const safetyStats = await AgentRun.aggregate([
    { $group: { _id: "$finalSafetySignal", count: { $sum: 1 } } }
  ]);
  const safetySignals: Record<string, number> = {};
  for (const item of safetyStats) {
    if (item._id) safetySignals[item._id] = item.count;
  }

  // Aggregate latency from AgentRuns
  const runSamples = await AgentRun.find({}).sort({ createdAt: -1 }).limit(50).lean();
  const runLatencies = runSamples
    .map((r) => {
      const start = new Date(r.createdAt).getTime();
      const end = new Date(r.updatedAt).getTime();
      return end - start;
    })
    .filter((ms) => Number.isFinite(ms) && ms >= 0);
  
  const averageAgentRunLatencyMs = runLatencies.length
    ? Math.round(runLatencies.reduce((sum, val) => sum + val, 0) / runLatencies.length)
    : 0;

  // Reflection loop fallback rate
  const fallbackUsedCount = await AgentRun.countDocuments({ fallbackUsed: true });

  const durations = recentRuns
    .map((run) => new Date(run.updatedAt ?? run.createdAt).getTime() - new Date(run.createdAt).getTime())
    .filter((value) => Number.isFinite(value) && value >= 0);
  const averageRunDurationMs = durations.length
    ? Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length)
    : 0;

  let totalUploads = allQualityLogs.length;
  let acceptedUploads = 0;
  let rejectedUploads = 0;
  let warningUploads = 0;
  let totalScoreSum = 0;
  let scoreCount = 0;
  let blurWarningCount = 0;
  let lowLightWarningCount = 0;
  let multiFaceRejectionCount = 0;
  let noFaceRejectionCount = 0;
  const warningFrequency: Record<string, number> = {};

  for (const log of allQualityLogs) {
    const meta = log.metadata || {};
    const status = String(meta.status || "");
    if (status === "PASS") acceptedUploads++;
    if (status === "WARNING") {
      acceptedUploads++;
      warningUploads++;
    }
    if (status === "FAIL") rejectedUploads++;

    const score = Number(meta.score);
    if (Number.isFinite(score)) {
      totalScoreSum += score;
      scoreCount++;
    }

    const warningsStr = String(meta.warnings || "");
    const failReasonsStr = String(meta.failReasons || "");
    const allReasons = (warningsStr + ", " + failReasonsStr).toLowerCase();

    if (allReasons.includes("blur") || allReasons.includes("sharpness")) {
      blurWarningCount++;
    }
    if (allReasons.includes("dark") || allReasons.includes("light") || allReasons.includes("shadow")) {
      lowLightWarningCount++;
    }
    if (allReasons.includes("multiple faces")) {
      multiFaceRejectionCount++;
    }
    if (allReasons.includes("no usable face") || allReasons.includes("no face")) {
      noFaceRejectionCount++;
    }

    const warningsArr = warningsStr.split(",").map(w => w.trim()).filter(Boolean);
    for (const w of warningsArr) {
      warningFrequency[w] = (warningFrequency[w] || 0) + 1;
    }
  }

  const averageQualityScore = scoreCount ? Math.round(totalScoreSum / scoreCount) : 0;
  const commonWarnings = Object.entries(warningFrequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([w]) => w)
    .join(", ") || "None";

  return {
    ok: true,
    metrics: {
      totalReports,
      totalUsers: auth.role === "admin" ? totalUsers : undefined,
      catalogCount,
      totalRecommendations,
      llmUsedRate: rate(llmUsedCount, totalRecommendations),
      fallbackRate: rate(fallbackCount, totalRecommendations),
      hallucinationGuardPassRate: rate(hallucinationPassed, totalRecommendations),
      safetyGuardCounts: {
        passed: safetyPassed,
        fallbackUsed: safetyFallback,
        blocked: safetyBlocked,
      },
      averageRunDurationMs,
      totalOrders,
      productAddToCartCount: addToCartCount,
      highRiskCasesCount: highRiskCount,
      uncertainCasesCount: uncertainCount,
      
      // New safety-grounded orchestrator stats
      orchestratorStats: {
        totalAgentRuns,
        averageAgentRunLatencyMs,
        intentDistribution,
        safetySignals,
        reflectionLoop: {
          fallbackUsedCount,
          fallbackUsedRate: rate(fallbackUsedCount, totalAgentRuns),
        },
        humanReviewCases: {
          open: totalHumanOpen,
          reviewed: totalHumanReviewed,
          dismissed: totalHumanDismissed,
          total: totalHumanOpen + totalHumanReviewed + totalHumanDismissed,
        }
      },
      
      qualityStats: {
        totalUploads,
        acceptedUploads,
        rejectedUploads,
        warningUploads,
        commonWarnings,
        averageQualityScore,
        blurWarningCount,
        lowLightWarningCount,
        multiFaceRejectionCount,
        noFaceRejectionCount,
      },
    },
    recentAgentRuns: recentRuns.map((run) => ({
      traceId: String(run._id),
      intent: run.intent,
      finalStatus: run.finalStatus,
      tools: run.tools ?? [],
      createdAt: run.createdAt,
    })),
    recentSafetyEvents: recentGroundings.map((grounding) => ({
      groundingId: String(grounding._id),
      mode: grounding.mode,
      llmUsed: grounding.llmUsed,
      hallucinationGuard: grounding.hallucinationGuard,
      safetyRecommendationGuard: grounding.safetyRecommendationGuard,
      fallbackReason: grounding.fallbackReason,
      createdAt: grounding.createdAt,
    })),
    recentEvaluationLogs: recentLogs.map((log) => serializeEvaluationLog(log, auth.role)),
  };
}

function rate(count: number, total: number) {
  return total ? Math.round((count / total) * 1000) / 10 : 0;
}

function serializeEvaluationLog(log: any, role: "admin" | "researcher" | "user") {
  const base = {
    id: String(log._id),
    scenario: log.scenario,
    feature: log.feature,
    status: log.status,
    createdAt: log.createdAt,
    updatedAt: log.updatedAt,
  };
  if (role === "researcher") return base;
  return {
    ...base,
    notes: log.notes,
    metadata: sanitizeForPersistence(log.metadata ?? {}),
  };
}
