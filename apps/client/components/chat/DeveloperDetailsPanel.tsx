"use client";

import { CriticReviewSummaryCard } from "../xai/CriticReviewSummaryCard";
import { AgentTraceReplayCard } from "../xai/AgentTraceReplayCard";
import { RecommendationGroundingCard } from "./RecommendationGroundingCard";
import { AgentActivityTimeline } from "./AgentActivityTimeline";

type DeveloperDetailsPanelProps = {
  message: {
    recommendationGrounding?: any;
    trace?: any;
    fallbackUsed?: boolean;
    safetyTriage?: any;
    skinSummary?: any;
  };
  onToggleDeveloperTrace?: () => void;
  viewMode?: string;
};

export function DeveloperDetailsPanel({
  message,
  onToggleDeveloperTrace,
  viewMode,
}: DeveloperDetailsPanelProps) {
  if (viewMode !== "expert") return null;

  // Retrieve details from message trace metadata
  const developerDetails = message.trace?.developerDetails || {};
  const criticReview = developerDetails.criticReview;
  const nodeHistory = message.trace?.timeline || [];
  const executedTools = developerDetails.executedTools || [];
  const fallbackUsed = developerDetails.fallbackUsed || message.fallbackUsed || false;

  // Format nodeHistory if they are in timeline shape
  const formattedNodes = nodeHistory.map((item: any) => ({
    node: item.label || item.node || "Step",
    status: item.status || "completed",
    timestamp: item.timestamp || new Date().toISOString(),
    safeSummary: item.explanation || item.safeSummary || "",
    latencyMs: item.durationMs,
  }));

  // Format executedTools
  const formattedTools = executedTools.map((item: any) => ({
    tool: item.tool || "api_tool",
    status: item.status || "success",
    latencyMs: item.latencyMs,
    safeSummary: item.safeSummary || "",
    errorCode: item.errorCode,
  }));

  const hasCritic = !!criticReview;
  const hasTimeline = formattedNodes.length > 0;
  const hasGrounding = !!message.recommendationGrounding;

  if (!hasCritic && !hasTimeline && !hasGrounding && !message.trace) return null;

  return (
    <details className="mt-2 rounded-2xl border border-slate-200/50 bg-slate-50/50 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/30">
      <summary className="cursor-pointer font-semibold text-slate-700 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-200">
        Technical Details & Developer Logs
      </summary>
      
      <div className="mt-3 space-y-4">
        {/* Safety Critic review details */}
        {hasCritic && (
          <CriticReviewSummaryCard
            review={criticReview}
            fallbackUsed={fallbackUsed}
          />
        )}

        {/* State replay timeline details */}
        {hasTimeline ? (
          <AgentTraceReplayCard
            nodeHistory={formattedNodes}
            executedTools={formattedTools}
          />
        ) : message.trace ? (
          <AgentActivityTimeline
            trace={message.trace}
            onToggleDeveloperTrace={onToggleDeveloperTrace}
          />
        ) : null}

        {/* Recommendation Grounding parameters details */}
        {message.recommendationGrounding && (
          <RecommendationGroundingCard
            grounding={message.recommendationGrounding}
            evidence={[]}
          />
        )}
      </div>
    </details>
  );
}
