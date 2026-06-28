import { Types } from "mongoose";
import { HumanReviewCase } from "../models/human-review-case";
import type { AgenticRunState } from "../types/agentic-state";

export async function flagHumanReviewIfNeeded(state: AgenticRunState): Promise<boolean> {
  const reasonCodes: string[] = [];
  let scope = "general_safety";

  // 1. Critic revision fallback was used
  if (state.fallbackUsed) {
    reasonCodes.push("CRITIC_FALLBACK_TRIGGERED");
    scope = "critic_failure";
  }

  // 2. High risk triage level
  if (state.riskLevel === "HIGH_RISK") {
    reasonCodes.push("HIGH_RISK_PROFILE");
    scope = "high_risk_consultation";
  }

  // 3. Low model confidence on severe features
  if (state.visualSummary) {
    const vis = state.visualSummary;
    const severity = String(vis.severity || "").toLowerCase();
    const confidences = (vis.confidences || {}) as Record<string, number>;
    
    // Check for severe acne/condition labels
    const isSevere = severity.includes("severe") || severity.includes("cystic") || severity.includes("nodular");
    
    // Check if confidence in classification is low (e.g. < 0.7)
    let minConf = 1.0;
    let hasConfidence = false;
    for (const val of Object.values(confidences)) {
      if (typeof val === "number") {
        minConf = Math.min(minConf, val);
        hasConfidence = true;
      }
    }

    if (isSevere && hasConfidence && minConf < 0.70) {
      reasonCodes.push("LOW_CONFIDENCE_SEVERE_FEATURES");
      scope = "expert_diagnostic_review";
    }
  }

  // 4. Any blocked tool executions due to safety policy
  const hasBlockedTool = state.executedTools.some((t) => t.status === "blocked");
  if (hasBlockedTool) {
    reasonCodes.push("TOOL_EXECUTION_BLOCKED");
  }

  if (reasonCodes.length > 0) {
    state.humanReviewRecommended = true;

    // Convert string conversionId to ObjectId safely
    let conversationId: Types.ObjectId | undefined;
    if (state.conversationId && Types.ObjectId.isValid(state.conversationId)) {
      conversationId = new Types.ObjectId(state.conversationId);
    }

    try {
      await HumanReviewCase.create({
        userId: state.userId || "anonymous",
        conversationId,
        reportId: state.reportId,
        scope,
        reasonCodes,
        safetyTriage: state.riskLevel || "UNCERTAIN",
        status: "open",
      });
      return true;
    } catch (err) {
      // Log error silently, do not crash the request
      console.error("Failed to create human review case:", err);
    }
  }

  return false;
}
