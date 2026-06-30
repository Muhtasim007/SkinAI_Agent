"use client";

import { cn } from "@/lib/utils";
import { shouldShowSeverityConfidence } from "@/lib/severity-validation";

export function ConfidenceBar({
  label,
  value,
  valuePct,
}: {
  label: string;
  value?: string;
  valuePct?: number;
}) {
  const isSeverity = label.toLowerCase().includes("severity");
  let showPct = valuePct !== undefined && valuePct !== null && !Number.isNaN(valuePct);

  if (isSeverity) {
    showPct = shouldShowSeverityConfidence({
      finalSeverity: value,
      confidence: typeof valuePct === "number" && valuePct > 1 ? valuePct / 100 : valuePct,
      severityStatus: value,
    });
  } else {
    const isInvalid = value === "not applicable" || value === "unknown" || value === "UNCERTAIN" || value === "not available";
    if (isInvalid) showPct = false;
  }

  const pct = showPct ? Math.max(0, Math.min(100, Math.round(valuePct!))) : null;
  const color =
    pct !== null && pct >= 70
      ? "bg-teal-500 dark:bg-teal-400"
      : pct !== null && pct >= 45
        ? "bg-amber-400 dark:bg-amber-300"
        : "bg-rose-400 dark:bg-rose-300";

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400">{label}</span>
        <span className="font-semibold text-slate-800 dark:text-slate-200 font-mono">
          {pct !== null ? `${pct}%` : "confidence not available"}
        </span>
      </div>
      {pct !== null ? (
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className={cn("h-full rounded-full transition-all duration-500", color)}
            style={{ width: `${pct}%` }}
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${label}: ${pct}%`}
          />
        </div>
      ) : null}
    </div>
  );
}

export function toPct(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return value <= 1 ? Math.round(value * 100) : Math.round(value);
}
