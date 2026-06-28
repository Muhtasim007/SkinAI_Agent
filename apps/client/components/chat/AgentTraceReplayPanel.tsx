"use client";

import { PlayCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AgentActivityTimeline } from "./AgentActivityTimeline";

type TraceRecord = Record<string, unknown>;

export function AgentTraceReplayPanel({
  trace,
  onLoadLatest,
}: {
  trace: TraceRecord | null;
  onLoadLatest?: () => void;
}) {
  return (
    <section className="space-y-3 border-b border-slate-200/70 p-4 dark:border-slate-800">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Trace Replay</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Step-by-step guardrail and tool-call replay for journal/demo transparency.</p>
        </div>
        {onLoadLatest ? (
          <Button type="button" variant="outline" size="sm" onClick={onLoadLatest}>
            <PlayCircle className="h-4 w-4" />
            Replay Latest
          </Button>
        ) : null}
      </div>
      <AgentActivityTimeline trace={trace} />
      {trace ? (
        <details className="rounded-2xl border border-slate-200/70 bg-white/78 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
          <summary className="cursor-pointer font-medium">Tool calls and guardrails</summary>
          <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-[11px] dark:bg-slate-900">
            {JSON.stringify(
              {
                toolCalls: trace.toolCalls,
                hallucinationGuard: trace.hallucinationGuard,
                safetyRecommendationGuard: trace.safetyRecommendationGuard,
                fallbackReason: trace.fallbackReason,
                selectedProductIds: trace.selectedProductIds,
                selectedProductSlugs: trace.selectedProductSlugs,
              },
              null,
              2,
            )}
          </pre>
        </details>
      ) : null}
    </section>
  );
}
