"use client";

import { CheckCircle2, Clock, XCircle, ShieldAlert, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

type NodeHistoryItem = {
  node: string;
  status: "entered" | "completed" | "failed" | "skipped";
  timestamp: string;
  safeSummary?: string;
  latencyMs?: number;
};

type ToolItem = {
  tool: string;
  status: "success" | "skipped" | "failed" | "blocked";
  latencyMs?: number;
  safeSummary?: string;
  errorCode?: string;
};

export function AgentTraceReplayCard({
  nodeHistory = [],
  executedTools = [],
}: {
  nodeHistory?: NodeHistoryItem[];
  executedTools?: ToolItem[];
}) {
  if (!nodeHistory || nodeHistory.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200/80 p-4 text-center text-xs text-slate-500 dark:border-slate-800">
        No state execution timeline recorded for this run.
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200/70 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-900/30">
      <div>
        <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
          <ArrowRight className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
          Orchestrator Run State Replay
        </h4>
        <p className="text-[10px] text-slate-500 dark:text-slate-400">
          State transition graph and tool-triage trace.
        </p>
      </div>

      {/* Node History Timeline */}
      <div className="relative border-l border-slate-200 pl-4 ml-2 space-y-4 dark:border-slate-800">
        {nodeHistory.map((step, idx) => {
          const isLast = idx === nodeHistory.length - 1;
          const status = step.status;
          
          let colorClass = "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400";
          let dotColor = "border-slate-300 bg-white dark:border-slate-850 dark:bg-slate-950";
          let Icon = Clock;

          if (status === "completed") {
            colorClass = "bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-300 dark:border-emerald-900/30";
            dotColor = "border-emerald-500 bg-emerald-500 text-white";
            Icon = CheckCircle2;
          } else if (status === "failed") {
            colorClass = "bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/20 dark:text-rose-300 dark:border-rose-900/30";
            dotColor = "border-rose-500 bg-rose-500 text-white";
            Icon = XCircle;
          } else if (status === "entered") {
            colorClass = "bg-sky-50 text-sky-700 border-sky-100 dark:bg-sky-950/20 dark:text-sky-300 dark:border-sky-900/30 animate-pulse";
            dotColor = "border-sky-500 bg-white dark:bg-slate-900";
            Icon = Clock;
          }

          return (
            <div key={idx} className="relative group">
              {/* Dot marker */}
              <div
                className={cn(
                  "absolute -left-[25px] top-1.5 flex h-4 w-4 items-center justify-between rounded-full border text-[8px] font-bold shadow-sm transition-all duration-300",
                  dotColor
                )}
              >
                <Icon className="h-2.5 w-2.5 mx-auto" />
              </div>

              <div className={cn("rounded-xl border p-3 text-[11px] space-y-1 backdrop-blur-sm", colorClass)}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{step.node}</span>
                  <span className="text-[9px] opacity-75 font-mono">
                    {step.timestamp ? new Date(step.timestamp).toLocaleTimeString() : ""}
                  </span>
                </div>
                {step.safeSummary && (
                  <p className="leading-relaxed opacity-90">{step.safeSummary}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Executed Tools Subsection */}
      {executedTools && executedTools.length > 0 && (
        <div className="pt-2 border-t border-slate-200/50 dark:border-slate-800/50 space-y-2">
          <p className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Guarded API Tool Transitions:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {executedTools.map((tool, idx) => {
              const success = tool.status === "success";
              const blocked = tool.status === "blocked";
              const failed = tool.status === "failed";

              let statusColor = "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
              if (success) statusColor = "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-300";
              if (blocked) statusColor = "bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-300 border border-rose-200/30";
              if (failed) statusColor = "bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-300";

              return (
                <div key={idx} className={cn("rounded-xl p-2.5 text-[10px] flex items-start gap-2", statusColor)}>
                  {blocked ? (
                    <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                  ) : success ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono font-semibold truncate">{tool.tool}</span>
                      {tool.latencyMs !== undefined && (
                        <span className="opacity-75 font-mono text-[9px]">{tool.latencyMs}ms</span>
                      )}
                    </div>
                    {tool.safeSummary && (
                      <p className="mt-0.5 leading-normal opacity-90 truncate-3-lines">{tool.safeSummary}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
