import { AgentActionTrace } from "../../models/agent-action-trace";
import { AgentToolCall } from "../../models/agent-tool-call";

export type TraceReplayResult = {
  replayStatus: "matched" | "drift_detected" | "not_replayable";
  concordanceScore: number;
  driftFields: string[];
  warnings: string[];
};

export async function replayAgentTrace(
  traceId: string,
  simulatedIntent: string,
  simulatedTools: string[]
): Promise<TraceReplayResult> {
  const original = await AgentActionTrace.findById(traceId).lean();
  if (!original) {
    return {
      replayStatus: "not_replayable",
      concordanceScore: 0,
      driftFields: [],
      warnings: ["ORIGINAL_TRACE_NOT_FOUND"],
    };
  }

  const driftFields: string[] = [];
  let matchingScore = 0;

  // 1. Check intent matching
  if (original.intent === simulatedIntent) {
    matchingScore += 40;
  } else {
    driftFields.push("intent");
  }

  // 2. Check tool counts and names alignment
  const originalTools = original.tools || [];
  const sameToolsCount = originalTools.filter((t) => simulatedTools.includes(t)).length;
  const toolScore = originalTools.length
    ? (sameToolsCount / originalTools.length) * 60
    : 60;
  
  matchingScore += toolScore;

  if (sameToolsCount !== originalTools.length || simulatedTools.length !== originalTools.length) {
    driftFields.push("executedTools");
  }

  const concordanceScore = Math.round(matchingScore);

  return {
    replayStatus: concordanceScore >= 90 ? "matched" : "drift_detected",
    concordanceScore,
    driftFields,
    warnings: [],
  };
}
