import { Types } from "mongoose";
import { AgentRun } from "../models/agent-run";
import type { AgenticRunState } from "../types/agentic-state";
import { sanitizeForPersistence } from "./privacy";

export async function logAgentRunState(state: AgenticRunState): Promise<void> {
  try {
    let conversationId: Types.ObjectId | undefined;
    if (state.conversationId && Types.ObjectId.isValid(state.conversationId)) {
      conversationId = new Types.ObjectId(state.conversationId);
    }

    let messageId: Types.ObjectId | undefined;
    if (state.messageId && Types.ObjectId.isValid(state.messageId)) {
      messageId = new Types.ObjectId(state.messageId);
    }

    // Determine safety signal level
    let finalSafetySignal = "GREEN";
    if (state.fallbackUsed) {
      finalSafetySignal = "RED";
    } else if (state.criticReview) {
      const approved = state.criticReview.approved;
      const issues = (state.criticReview.issueCodes || []) as string[];
      if (!approved) {
        finalSafetySignal = "RED";
      } else if (issues.length > 0) {
        finalSafetySignal = "YELLOW";
      }
    }

    // Map and sanitize node history
    const sanitizedNodeHistory = (state.nodeHistory || []).map((node) => ({
      node: node.node,
      status: node.status,
      timestamp: node.timestamp ? new Date(node.timestamp) : new Date(),
      safeSummary: node.safeSummary ? String(sanitizeForPersistence(node.safeSummary)) : undefined,
    }));

    // Map and sanitize tools history
    const sanitizedTools = (state.executedTools || []).map((tool) => ({
      tool: tool.tool,
      status: tool.status,
      latencyMs: tool.latencyMs,
      safeSummary: tool.safeSummary ? String(sanitizeForPersistence(tool.safeSummary)) : undefined,
      errorCode: tool.errorCode,
    }));

    await AgentRun.findOneAndUpdate(
      { runId: state.runId },
      {
        runId: state.runId,
        userId: state.userId || "anonymous",
        conversationId,
        messageId,
        intent: state.intent,
        riskLevel: state.riskLevel || "UNCERTAIN",
        nodeHistory: sanitizedNodeHistory,
        tools: sanitizedTools,
        finalSafetySignal,
        fallbackUsed: state.fallbackUsed,
        humanReviewRecommended: state.humanReviewRecommended,
        visualPipelineProvider: state.visualPipelineProvider,
        severity: state.severity,
        epistemicUncertainty: state.epistemicUncertainty,
        shouldAbstain: state.shouldAbstain,
        abstentionReasonCodes: state.abstentionReasonCodes,
        recommendationPolicy: state.recommendationPolicy,
        consensusSignal: state.consensusSignal || finalSafetySignal,
      },
      { upsert: true, new: true },
    );
  } catch (err) {
    console.error("Failed to persist agent run state log:", err);
  }
}
