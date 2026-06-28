"use client";

import * as React from "react";
import { CheckCircle2, Circle, XCircle } from "lucide-react";
import type { ApiRecord } from "@/lib/backend";

export function RoutineCalendar({ logs }: { logs: ApiRecord[] }) {
  const last7Days = React.useMemo(() => {
    const list: { dateStr: string; dayName: string; dayNum: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      list.push({
        dateStr,
        dayName: d.toLocaleDateString(undefined, { weekday: "short" }),
        dayNum: d.getDate(),
      });
    }
    return list;
  }, []);

  return (
    <section className="rounded-3xl border border-slate-200 bg-white/70 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950/70">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3">
        Last 7 Days Status
      </h3>
      <div className="grid grid-cols-7 gap-1">
        {last7Days.map((day) => {
          const log = logs.find((l) => String(l.date) === day.dateStr);
          const morningDone = (((log as any)?.morningCompletedStepIds || []) as string[]).length > 0;
          const eveningDone = (((log as any)?.eveningCompletedStepIds || []) as string[]).length > 0;
          const bothDone = morningDone && eveningDone;
          const partiallyDone = morningDone || eveningDone;

          return (
            <div key={day.dateStr} className="flex flex-col items-center p-1 rounded-xl bg-slate-50/50 dark:bg-slate-900/30 border border-slate-200/40 dark:border-slate-800/40">
              <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500">{day.dayName}</span>
              <span className="text-xs font-mono font-bold mt-1 text-slate-800 dark:text-slate-200">{day.dayNum}</span>
              <div className="mt-2 shrink-0">
                {bothDone ? (
                  <CheckCircle2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                ) : (log as any)?.skippedReason ? (
                  <span title={`Skipped: ${String((log as any).skippedReason)}`}>
                    <XCircle className="h-4 w-4 text-amber-500" />
                  </span>
                ) : partiallyDone ? (
                  <Circle className="h-4 w-4 text-teal-400 fill-teal-400/20" />
                ) : (
                  <Circle className="h-4 w-4 text-slate-200 dark:text-slate-800" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
