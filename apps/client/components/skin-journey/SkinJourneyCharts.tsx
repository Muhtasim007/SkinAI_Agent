"use client";

import * as React from "react";
import type { ApiRecord } from "@/lib/backend";

export function SkinJourneyCharts({ reports }: { reports: ApiRecord[] }) {
  const data = [...reports].sort(
    (a, b) => new Date(String(a.generatedAt)).getTime() - new Date(String(b.generatedAt)).getTime()
  );

  const maxLesions = Math.max(...data.map((r) => Number(r.yoloCount ?? 0)), 5);
  const maxQuality = 100;

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Lesion Count Trend */}
      <section className="rounded-3xl border border-slate-200 bg-white/70 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/70">
        <div>
          <h3 className="text-sm font-semibold">Lesion Count Trend</h3>
          <p className="text-[10px] text-slate-500">Estimated active spots detected visually over time</p>
        </div>
        <div className="mt-8 flex h-32 items-end justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 px-2">
          {data.map((r, index) => {
            const count = Number(r.yoloCount ?? 0);
            const percent = (count / maxLesions) * 100;
            const date = new Date(String(r.generatedAt)).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            });
            return (
              <div key={index} className="group relative flex flex-1 flex-col items-center">
                {/* Tooltip */}
                <div className="absolute -top-10 scale-0 rounded-lg bg-slate-900 px-2 py-1 text-[10px] text-white opacity-0 transition group-hover:scale-100 group-hover:opacity-100 dark:bg-slate-800 pointer-events-none whitespace-nowrap z-10 shadow-lg">
                  {count} lesion(s)
                </div>
                {/* Bar */}
                <div
                  style={{ height: `${percent}%` }}
                  className="w-full rounded-t-lg bg-gradient-to-t from-teal-500/60 to-teal-500 group-hover:from-teal-600 group-hover:to-teal-600 transition-all duration-300 min-h-[4px]"
                />
                {/* Label */}
                <span className="absolute -bottom-6 text-[9px] text-slate-400 font-mono tracking-tight whitespace-nowrap">
                  {date}
                </span>
              </div>
            );
          })}
        </div>
        <div className="h-6" /> {/* spacer for labels */}
      </section>

      {/* Quality Score Trend */}
      <section className="rounded-3xl border border-slate-200 bg-white/70 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/70">
        <div>
          <h3 className="text-sm font-semibold">Image Quality Score Trend</h3>
          <p className="text-[10px] text-slate-500">Visual assessment score over time</p>
        </div>
        <div className="mt-8 flex h-32 items-end justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 px-2">
          {data.map((r, index) => {
            const score = Number(r.qualityScore ?? 0);
            const percent = (score / maxQuality) * 100;
            const date = new Date(String(r.generatedAt)).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            });
            return (
              <div key={index} className="group relative flex flex-1 flex-col items-center">
                {/* Tooltip */}
                <div className="absolute -top-10 scale-0 rounded-lg bg-slate-900 px-2 py-1 text-[10px] text-white opacity-0 transition group-hover:scale-100 group-hover:opacity-100 dark:bg-slate-800 pointer-events-none whitespace-nowrap z-10 shadow-lg">
                  Score: {score}/100 ({String(r.qualityStatus || "PASS")})
                </div>
                {/* Bar */}
                <div
                  style={{ height: `${percent}%` }}
                  className={`w-full rounded-t-lg bg-gradient-to-t group-hover:opacity-90 transition-all duration-300 min-h-[4px] ${
                    r.qualityStatus === "FAIL"
                      ? "from-red-500/50 to-red-500"
                      : r.qualityStatus === "WARNING"
                        ? "from-amber-500/50 to-amber-500"
                        : "from-teal-500/50 to-teal-500"
                  }`}
                />
                {/* Label */}
                <span className="absolute -bottom-6 text-[9px] text-slate-400 font-mono tracking-tight whitespace-nowrap">
                  {date}
                </span>
              </div>
            );
          })}
        </div>
        <div className="h-6" /> {/* spacer for labels */}
      </section>
    </div>
  );
}
