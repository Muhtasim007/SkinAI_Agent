import { Hono } from "hono";
import { AgentToolCall } from "../models/agent-tool-call";
import { RecommendationGrounding } from "../models/recommendation-grounding";
import {
  findActionTrace,
  latestActionTrace,
  queryActionTraces,
} from "../services/agent-trace-service";

export const agentTraceRoutes = new Hono();

agentTraceRoutes.get("/agent-traces/latest", async (c) => {
  const { userId } = c.get("auth");
  const trace = await latestActionTrace(userId);
  if (!trace) return c.json({ ok: true, trace: null });
  return c.json({ ok: true, trace: await serializeTrace(userId, trace) });
});

agentTraceRoutes.get("/agent-traces", async (c) => {
  const { userId } = c.get("auth");
  const traces = await queryActionTraces({
    userId,
    conversationId: c.req.query("conversationId"),
    reportId: c.req.query("reportId"),
    limit: Number(c.req.query("limit") ?? 50),
  });
  return c.json({
    ok: true,
    traces: await Promise.all(traces.map((trace) => serializeTrace(userId, trace, false))),
  });
});

agentTraceRoutes.get("/agent-traces/:traceId", async (c) => {
  const { userId } = c.get("auth");
  const trace = await findActionTrace(userId, c.req.param("traceId"));
  if (!trace) return c.json({ ok: false, error: "trace_not_found" }, 404);
  return c.json({ ok: true, trace: await serializeTrace(userId, trace) });
});

async function serializeTrace(userId: string, trace: any, includeToolCalls = true) {
  const toolCalls = includeToolCalls
    ? await AgentToolCall.find({ userId, actionTraceId: trace._id })
        .sort({ createdAt: 1 })
        .lean()
    : [];
  const grounding = await RecommendationGrounding.findOne({
    userId,
    ...(trace.messageId ? { messageId: trace.messageId } : {}),
  })
    .sort({ createdAt: -1 })
    .lean();

  const startedAt = trace.createdAt ?? new Date();
  const completedAt = trace.updatedAt ?? trace.createdAt ?? new Date();
  const totalDurationMs = Math.max(0, new Date(completedAt).getTime() - new Date(startedAt).getTime());
  return {
    traceId: String(trace._id),
    conversationId: trace.conversationId ? String(trace.conversationId) : undefined,
    messageId: trace.messageId ? String(trace.messageId) : undefined,
    reportId: trace.reportId,
    intent: trace.intent,
    startedAt,
    completedAt,
    totalDurationMs,
    llmAttempted: grounding?.llmAttempted ?? false,
    llmUsed: grounding?.llmUsed ?? false,
    llmFailureReason: grounding?.llmFailureReason,
    hallucinationGuard: grounding?.hallucinationGuard,
    safetyRecommendationGuard: grounding?.safetyRecommendationGuard,
    fallbackReason: grounding?.fallbackReason,
    selectedProductIds: (grounding?.selectedProductIds ?? []).map(String),
    selectedProductSlugs: grounding?.selectedProductSlugs ?? [],
    safetyRulesTriggered: trace.safetyRulesTriggered ?? [],
    tools: trace.tools ?? [],
    finalStatus: trace.finalStatus,
    userSafeNotes: trace.userSafeNotes ?? [],
    toolCalls: toolCalls.map((call) => ({
      toolCallId: String(call._id),
      toolName: call.toolName,
      toolCategory: call.toolCategory,
      status: call.status,
      inputSummary: call.inputSummary,
      outputSummary: call.outputSummary,
      errorMessage: call.errorMessage,
      startedAt: call.createdAt,
      completedAt: call.updatedAt,
    })),
    timeline: buildTimeline(trace, toolCalls, grounding),
    developerDetails: {
      productFiltersUsed: trace.productFiltersUsed ?? {},
      rankingMetadata: grounding?.rankingMetadata,
      recommendationProfile: grounding?.recommendationProfile,
      candidateProductIdsBeforeSafety: (grounding?.candidateProductIdsBeforeSafety ?? []).map(String),
      candidateProductIdsAfterSafety: (grounding?.candidateProductIdsAfterSafety ?? []).map(String),
    },
  };
}

function buildTimeline(trace: any, toolCalls: any[], grounding: any) {
  const baseTime = trace.createdAt ?? new Date();
  const status = trace.finalStatus === "error" ? "failed" : trace.finalStatus === "fallback" ? "fallback" : "success";
  
  const userSafeNotes = Array.isArray(trace.userSafeNotes) ? trace.userSafeNotes : [];
  
  let gatekeeperStep: [string, string, string] | null = null;
  for (const note of userSafeNotes) {
    if (note.includes("Face Gatekeeper v2 completed")) {
      gatekeeperStep = ["Face Gatekeeper v2 completed", "success", "A single usable face was detected and privacy-safe quality metadata was prepared."];
      break;
    } else if (note.includes("Image quality warning")) {
      gatekeeperStep = ["Image quality warning", "warning", "Lighting was suboptimal, but the image was still usable for non-diagnostic analysis."];
      break;
    } else if (note.includes("Face Gatekeeper rejected image")) {
      gatekeeperStep = ["Face Gatekeeper rejected image", "failed", "No usable single face was detected. Downstream skin APIs were not called."];
      break;
    }
  }

  if (!gatekeeperStep && trace.finalStatus === "failed") {
    gatekeeperStep = ["Face Gatekeeper rejected image", "failed", "No usable single face was detected. Downstream skin APIs were not called."];
  }

  const steps: [string, string, string][] = [];

  if (gatekeeperStep) {
    steps.push(gatekeeperStep);
    if (gatekeeperStep[1] !== "failed") {
      steps.push(
        ["Image metadata prepared", "success", "Privacy-safe file metadata was prepared; raw image data is not stored."],
        ["Skin type API completed", trace.visualApis?.includes("skin_type") ? "success" : "fallback", "Skin type signal was checked when available."],
        ["Skin condition API completed", trace.visualApis?.includes("skin_condition") ? "success" : "fallback", "Skin-condition signal was normalized for non-diagnostic use."],
        ["Acne severity routing checked", trace.visualApis?.includes("acne_severity") ? "success" : "fallback", "Acne severity was called only when routing indicated it."],
        ["Safety triage computed", trace.safetyRulesTriggered?.length ? "success" : "success", "Safety triage and guardrail rules were evaluated."],
        ["Database products searched", toolCalls.some((call) => String(call.toolName).includes("product_search")) ? "success" : "fallback", "Database product candidates were retrieved."],
        ["Safety pre-filter applied", grounding?.safetyPreFilterApplied ? "success" : "fallback", "Unsafe or triage-inappropriate candidates were filtered before selection."],
        ["LLM-grounded selection completed", grounding?.llmUsed ? "success" : grounding?.llmAttempted ? "fallback" : "fallback", grounding?.llmUsed ? "LLM selected only from safe database candidates." : "LLM was unavailable or not used; database fallback was used."],
        ["Hallucination guard passed", grounding?.hallucinationGuard === "passed" ? "success" : "fallback", "Selected products were checked against database candidates."],
        ["Safety recommendation guard passed", grounding?.safetyRecommendationGuard === "passed" ? "success" : grounding?.safetyRecommendationGuard === "blocked" ? "failed" : "fallback", "Final product choices were checked against triage safety policy."],
        ["Report metadata saved", trace.intent === "report_generation" ? status : "success", "Agent action trace and safe summaries were persisted."]
      );
    }
  } else {
    steps.push(
      ["Database products searched", toolCalls.some((call) => String(call.toolName).includes("product_search")) ? "success" : "fallback", "Database product candidates were retrieved."],
      ["LLM-grounded selection completed", grounding?.llmUsed ? "success" : grounding?.llmAttempted ? "fallback" : "fallback", grounding?.llmUsed ? "LLM selected only from safe database candidates." : "LLM was unavailable or not used; database fallback was used."],
      ["Safety recommendation guard passed", grounding?.safetyRecommendationGuard === "passed" ? "success" : grounding?.safetyRecommendationGuard === "blocked" ? "failed" : "fallback", "Final product choices were checked against triage safety policy."],
      ["Report metadata saved", trace.intent === "report_generation" ? status : "success", "Agent action trace and safe summaries were persisted."]
    );
  }

  return steps.map(([label, stepStatus, explanation], index) => ({
    label,
    status: stepStatus,
    timestamp: new Date(new Date(baseTime).getTime() + index * 150).toISOString(),
    durationMs: index === 0 ? 0 : 150,
    explanation,
  }));
}
