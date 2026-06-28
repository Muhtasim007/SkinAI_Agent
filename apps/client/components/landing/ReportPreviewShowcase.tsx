"use client";

export function ReportPreviewShowcase() {
  return (
    <section id="reports" className="border-y border-slate-200/70 bg-slate-50/80 px-4 py-20 dark:border-slate-800 dark:bg-slate-950/45 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-teal-700 dark:text-teal-300">Clinical-style report</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-normal text-slate-950 dark:text-white sm:text-4xl">
            Reports built around metadata, evidence, and view modes
          </h2>
          <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
            Patient View keeps reports concise. Expert View exposes guardrails, confidence context, evidence coverage, and session-only XAI availability.
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200/80 bg-white/80 p-5 shadow-2xl shadow-slate-900/10 backdrop-blur dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-slate-950 dark:text-white">SkinAgent Report</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Model-estimated result summary</p>
            </div>
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
              LOW_RISK
            </span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              ["Input quality", "PASS"],
              ["Safety triage", "MODERATE_RISK"],
              ["Recommendation source", "Database-grounded"],
              ["Image stored", "No"],
              ["Expert details", "Available"],
              ["PDF export", "Available"],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/70">
                <div className="text-[10px] uppercase tracking-[0.16em] text-slate-400">{label}</div>
                <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">{value}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-2xl border border-teal-200 bg-teal-50 p-4 text-xs leading-6 text-teal-900 dark:border-teal-900/60 dark:bg-teal-950/30 dark:text-teal-100">
            Evidence notes are available for selected product ingredients. XAI overlays are generated only for the current session image and are not included in the standard PDF.
          </div>
        </div>
      </div>
    </section>
  );
}
