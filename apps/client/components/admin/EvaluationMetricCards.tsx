"use client";

import * as React from "react";
import type { ApiRecord } from "@/lib/backend";

export function EvaluationMetricCards({ metrics }: { metrics: ApiRecord | null }) {
  const getRate = (val: unknown) => {
    return val === undefined || val === null ? "0%" : `${String(val)}%`;
  };

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/72">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          LLM recommendation usage
        </div>
        <div className="mt-2 text-2xl font-semibold">{getRate(metrics?.llmUsedRate)}</div>
        <div className="mt-1 text-[10px] text-slate-400">Rate of LLM-grounded recommended lists</div>
      </div>

      <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/72">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Rule-based fallback rate
        </div>
        <div className="mt-2 text-2xl font-semibold">{getRate(metrics?.fallbackRate)}</div>
        <div className="mt-1 text-[10px] text-slate-400">Rate of fallback to hardcoded heuristics</div>
      </div>

      <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/72">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Hallucination guard pass rate
        </div>
        <div className="mt-2 text-2xl font-semibold">{getRate(metrics?.hallucinationGuardPassRate)}</div>
        <div className="mt-1 text-[10px] text-slate-400">Product validation grounding validation pass rate</div>
      </div>
    </div>
  );
}
