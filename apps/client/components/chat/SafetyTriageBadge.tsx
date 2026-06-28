"use client";

import { cn } from "@/lib/utils";

export function SafetyTriageBadge({ level }: { level?: unknown }) {
  const text = String(level ?? "UNKNOWN");
  return (
    <span
      className={cn(
        "inline-flex w-fit rounded-full border px-2.5 py-1 text-[11px] font-semibold tracking-wide",
        text === "LOW_RISK" && "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
        text === "MODERATE_RISK" && "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300",
        text === "HIGH_RISK" && "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300",
        text === "UNCERTAIN" && "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300",
      )}
    >
      {text}
    </span>
  );
}
