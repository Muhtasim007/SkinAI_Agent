"use client";

import * as React from "react";
import type { ApiRecord } from "@/lib/backend";

export function SafetyDistributionChart({ metrics }: { metrics: ApiRecord | null }) {
  const counts = (metrics?.safetyGuardCounts as ApiRecord) || {};
  const passed = Number(counts?.passed ?? 0);
  const fallback = Number(counts?.fallbackUsed ?? 0);
  const blocked = Number(counts?.blocked ?? 0);
  const total = passed + fallback + blocked || 1;

  const passedPct = Math.round((passed / total) * 100);
  const fallbackPct = Math.round((fallback / total) * 100);
  const blockedPct = Math.round((blocked / total) * 100);

  return (
    <section className="rounded-3xl border border-slate-200 bg-white/70 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/70">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-4">
        Safety Guardrail Action Distribution
      </h3>
      <div className="space-y-4">
        {/* Horizontal stacked bar */}
        <div className="flex h-4 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            style={{ width: `${passedPct}%` }}
            className="bg-emerald-500 transition-all duration-300"
            title={`Passed: ${passedPct}%`}
          />
          <div
            style={{ width: `${fallbackPct}%` }}
            className="bg-amber-500 transition-all duration-300"
            title={`Fallback: ${fallbackPct}%`}
          />
          <div
            style={{ width: `${blockedPct}%` }}
            className="bg-red-500 transition-all duration-300"
            title={`Blocked: ${blockedPct}%`}
          />
        </div>

        {/* Legend */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div>
            <div className="flex items-center justify-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">Passed</span>
            </div>
            <div className="mt-1 font-mono font-bold">{passedPct}%</div>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">Fallback</span>
            </div>
            <div className="mt-1 font-mono font-bold">{fallbackPct}%</div>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1">
              <span className="h-2 w-2 rounded-full bg-red-500" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">Blocked</span>
            </div>
            <div className="mt-1 font-mono font-bold">{blockedPct}%</div>
          </div>
        </div>
      </div>
    </section>
  );
}
