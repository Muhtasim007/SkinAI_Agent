import * as React from "react";

interface UncertaintyBadgeProps {
  uncertainty?: number;
  provider?: string;
}

/**
 * Displays calibrated epistemic uncertainty values in Expert View.
 */
export function UncertaintyBadge({ uncertainty, provider }: UncertaintyBadgeProps) {
  if (uncertainty === undefined) return null;
  const isHigh = uncertainty >= 0.45;
  
  return (
    <div className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-350">
      <span>Pipeline: <strong className="text-teal-650 dark:text-teal-400">{provider || "unknown"}</strong></span>
      <span className="w-1 h-1 rounded-full bg-slate-300"></span>
      <span>Uncertainty: <strong className={isHigh ? "text-amber-600" : "text-emerald-600"}>{uncertainty.toFixed(2)}</strong></span>
    </div>
  );
}
