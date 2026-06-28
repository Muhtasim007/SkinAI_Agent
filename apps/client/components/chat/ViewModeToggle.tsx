"use client";

import * as React from "react";

export function ViewModeToggle({
  viewMode,
  onChange,
}: {
  viewMode: "patient" | "expert";
  onChange: (mode: "patient" | "expert") => void;
}) {
  return (
    <div className="inline-flex items-center gap-1 rounded-full bg-slate-100 p-0.5 text-[11px] font-semibold dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800">
      <button
        type="button"
        role="tab"
        aria-selected={viewMode === "patient"}
        aria-label="Switch to Patient view: Simplified non-diagnostic summary and routine guidance"
        onClick={() => onChange("patient")}
        className={`rounded-full px-2.5 py-0.5 transition-all outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 ${
          viewMode === "patient"
            ? "bg-white text-slate-950 shadow-sm dark:bg-slate-850 dark:text-slate-50 font-bold"
            : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
        }`}
      >
        Patient
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={viewMode === "expert"}
        aria-label="Switch to Expert view: Shows model confidence, quality metrics, safety rules, grounding, and trace metadata"
        onClick={() => onChange("expert")}
        className={`rounded-full px-2.5 py-0.5 transition-all outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 ${
          viewMode === "expert"
            ? "bg-white text-slate-950 shadow-sm dark:bg-slate-850 dark:text-slate-50 font-bold"
            : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
        }`}
      >
        Expert
      </button>
    </div>
  );
}
