"use client";

import * as React from "react";
import { Award, Percent } from "lucide-react";
import type { ApiRecord } from "@/lib/backend";

export function RoutineAdherenceCard({ logs, routine }: { logs: ApiRecord[]; routine: ApiRecord }) {
  const stats = React.useMemo(() => {
    const totalDays = 7;
    const past7Days: string[] = [];
    for (let i = 0; i < totalDays; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      past7Days.push(d.toISOString().split("T")[0]);
    }

    const tracked = logs.filter((l) => past7Days.includes(String(l.date)));
    const fullyCompleted = tracked.filter(
      (l) => {
        const morningIds = (l.morningCompletedStepIds as string[]) || [];
        const eveningIds = (l.eveningCompletedStepIds as string[]) || [];
        return morningIds.length > 0 && eveningIds.length > 0;
      }
    ).length;

    const rate = Math.round((fullyCompleted / totalDays) * 100);

    return { rate, fullyCompleted };
  }, [logs]);

  return (
    <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/72 flex flex-col justify-between space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Adherence Summary
        </h3>
        <Award className="h-4 w-4 text-teal-600 dark:text-teal-400" />
      </div>

      <div className="flex items-center gap-4">
        <div className="relative grid h-14 w-14 place-items-center rounded-full bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-400 font-bold text-lg font-mono border-2 border-teal-200/60 dark:border-teal-900/60">
          {stats.rate}%
        </div>
        <div className="space-y-1 text-xs">
          <div className="font-bold text-slate-800 dark:text-slate-200">
            {stats.fullyCompleted} of 7 days completed
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            Adherence calculation is model-estimated using your saved routine checklists.
          </p>
        </div>
      </div>
    </div>
  );
}
