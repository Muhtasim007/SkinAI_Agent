import * as React from "react";

interface LesionCountSummaryProps {
  lesionCounts?: {
    comedones?: number;
    papules?: number;
    pustules?: number;
    nodules?: number;
    total?: number;
  };
}

/**
 * Displays localized estimated lesion counts when available in Expert View.
 */
export function LesionCountSummary({ lesionCounts }: LesionCountSummaryProps) {
  if (!lesionCounts) return null;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 text-xs bg-slate-50/50 dark:bg-slate-900/50">
      <h4 className="font-semibold text-slate-800 dark:text-slate-200">Estimated Visual Skin Features</h4>
      <div className="grid grid-cols-2 gap-2 text-slate-650 dark:text-slate-400">
        <div>Comedones: <strong>{lesionCounts.comedones ?? 0}</strong></div>
        <div>Papules: <strong>{lesionCounts.papules ?? 0}</strong></div>
        <div>Pustules: <strong>{lesionCounts.pustules ?? 0}</strong></div>
        <div>Nodules: <strong>{lesionCounts.nodules ?? 0}</strong></div>
      </div>
      <div className="border-t border-slate-150 dark:border-slate-800 pt-2 font-bold text-slate-850 dark:text-slate-200 flex justify-between">
        <span>Total Detected:</span>
        <span>{lesionCounts.total ?? 0}</span>
      </div>
    </div>
  );
}
