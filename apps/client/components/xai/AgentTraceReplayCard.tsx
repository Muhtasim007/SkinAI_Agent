import * as React from "react";

interface AgentTraceReplayCardProps {
  trace?: Array<{
    node: string;
    status: string;
    safeSummary?: string;
    latencyMs?: number;
  }>;
  nodeHistory?: any[];
  executedTools?: any[];
}

/**
 * Renders node execution traces in clinical/expert view.
 */
export function AgentTraceReplayCard({ trace, nodeHistory, executedTools }: AgentTraceReplayCardProps) {
  let displayTrace = trace;
  if (!displayTrace && nodeHistory) {
    displayTrace = nodeHistory.map((n) => {
      const toolMatch = executedTools?.find((t: any) => t.tool === n.node);
      return {
        node: n.node,
        status: n.status,
        safeSummary: n.safeSummary || toolMatch?.safeSummary || "",
        latencyMs: n.latencyMs || toolMatch?.latencyMs
      };
    });
  }

  if (!displayTrace || displayTrace.length === 0) return null;

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4.5 space-y-3 bg-white dark:bg-slate-950/40">
      <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Agent Transition State History</h4>
      <div className="relative border-l border-slate-200 dark:border-slate-800 ml-2 pl-4 space-y-4 text-xs">
        {displayTrace.map((item, idx) => {
          const isSuccess = item.status === "completed" || item.status === "success";
          const isFailed = item.status === "failed";
          const isBlocked = item.status === "blocked" || item.status === "skipped";
          
          let color = "bg-slate-300 dark:bg-slate-700";
          if (isSuccess) color = "bg-emerald-500 dark:bg-emerald-400";
          if (isFailed) color = "bg-red-500 dark:bg-red-400";
          if (isBlocked) color = "bg-amber-500 dark:bg-amber-400";

          return (
            <div key={idx} className="relative">
              <span className={`absolute -left-[21px] top-1.5 w-2 h-2 rounded-full ${color}`} />
              <div className="flex justify-between items-start font-semibold text-slate-800 dark:text-slate-200">
                <span>{item.node}</span>
                {item.latencyMs !== undefined && (
                  <span className="text-[9px] text-slate-400 dark:text-slate-500 font-mono">{item.latencyMs}ms</span>
                )}
              </div>
              {item.safeSummary && (
                <p className="text-[10px] text-slate-500 dark:text-slate-450 leading-relaxed mt-0.5">
                  {item.safeSummary}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
