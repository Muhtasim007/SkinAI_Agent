import * as React from "react";
import { UncertaintyBadge } from "../analysis/UncertaintyBadge";
import { LesionCountSummary } from "../analysis/LesionCountSummary";
import { AgentTraceReplayCard } from "../xai/AgentTraceReplayCard";

interface ExpertUncertaintyDetailsProps {
  provider?: string;
  uncertainty?: number;
  threshold?: number;
  reasonCodes?: string[];
  lesionCounts?: any;
  consensusSignal?: string;
  trace?: any[];
}

/**
 * Grouped calibration and metric analytics for Expert View display.
 */
export function ExpertUncertaintyDetails({
  provider,
  uncertainty,
  threshold,
  reasonCodes,
  lesionCounts,
  consensusSignal,
  trace
}: ExpertUncertaintyDetailsProps) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3.5 bg-slate-50/20 dark:bg-slate-900/20">
      <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Expert Visual & Calibration Details</h4>
      
      <div className="flex flex-wrap gap-2">
        <UncertaintyBadge uncertainty={uncertainty} provider={provider} />
        {consensusSignal && (
          <span className="inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-350">
            Consensus: <strong className={consensusSignal === "RED" ? "text-red-500" : consensusSignal === "YELLOW" ? "text-amber-500" : "text-emerald-500"}>{consensusSignal}</strong>
          </span>
        )}
      </div>

      {reasonCodes && reasonCodes.length > 0 && (
        <div className="text-xs text-slate-650 dark:text-slate-400">
          <span>Reason Codes: </span>
          <span className="font-mono text-[10px] bg-black/5 dark:bg-white/5 px-2 py-0.5 rounded">{reasonCodes.join(", ")}</span>
        </div>
      )}

      {lesionCounts && <LesionCountSummary lesionCounts={lesionCounts} />}
      {trace && <AgentTraceReplayCard trace={trace} />}
    </div>
  );
}
