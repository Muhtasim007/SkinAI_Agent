"use client";

import * as React from "react";
import type { ApiRecord } from "@/lib/backend";

export function QualityDistributionChart({ metrics }: { metrics: ApiRecord | null }) {
  const stats = (metrics?.qualityStats as ApiRecord) || {};
  const pass = Number(stats?.acceptedUploads ?? 0) - Number(stats?.warningUploads ?? 0);
  const warning = Number(stats?.warningUploads ?? 0);
  const fail = Number(stats?.rejectedUploads ?? 0);
  const total = pass + warning + fail || 1;

  const passPct = Math.round((pass / total) * 100);
  const warningPct = Math.round((warning / total) * 100);
  const failPct = Math.round((fail / total) * 100);

  return (
    <section className="rounded-3xl border border-slate-200 bg-white/70 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/70">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-4">
        Image Quality Upload Distribution
      </h3>
      <div className="space-y-4">
        {/* Horizontal stacked bar */}
        <div className="flex h-4 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            style={{ width: `${passPct}%` }}
            className="bg-emerald-500 transition-all duration-300"
            title={`Pass: ${passPct}%`}
          />
          <div
            style={{ width: `${warningPct}%` }}
            className="bg-amber-500 transition-all duration-300"
            title={`Warning: ${warningPct}%`}
          />
          <div
            style={{ width: `${failPct}%` }}
            className="bg-red-500 transition-all duration-300"
            title={`Fail: ${failPct}%`}
          />
        </div>

        {/* Legend */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div>
            <div className="flex items-center justify-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">Pass</span>
            </div>
            <div className="mt-1 font-mono font-bold">{passPct}%</div>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">Warning</span>
            </div>
            <div className="mt-1 font-mono font-bold">{warningPct}%</div>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1">
              <span className="h-2 w-2 rounded-full bg-red-500" />
              <span className="font-semibold text-slate-700 dark:text-slate-300">Fail</span>
            </div>
            <div className="mt-1 font-mono font-bold">{failPct}%</div>
          </div>
        </div>
      </div>
    </section>
  );
}
