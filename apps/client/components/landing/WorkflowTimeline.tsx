"use client";

const steps = [
  "Upload or capture image",
  "Face Gatekeeper v2 validates input",
  "Image quality and OOD checks run",
  "Visual APIs estimate skin attributes",
  "Safety triage decides response policy",
  "Database products are safety-filtered",
  "Recommendations are grounded and checked",
  "Expert View can request real XAI",
  "Privacy-safe report can be generated",
];

export function WorkflowTimeline() {
  return (
    <section id="workflow" className="border-y border-slate-200/70 bg-white/55 px-4 py-20 backdrop-blur dark:border-slate-800 dark:bg-slate-950/35 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-teal-700 dark:text-teal-300">Demo workflow</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-normal text-slate-950 dark:text-white sm:text-4xl">
              From image gatekeeping to report generation
            </h2>
            <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
              Each step uses estimate, support, and guidance language because outputs are model-estimated and sensitive to capture quality.
            </p>
          </div>
          <div className="relative grid gap-3 sm:grid-cols-2">
            <div className="absolute left-4 top-4 hidden h-[calc(100%-2rem)] w-px bg-gradient-to-b from-teal-300 via-slate-200 to-transparent sm:block dark:from-teal-700 dark:via-slate-800" aria-hidden="true" />
            {steps.map((step, index) => (
              <div key={step} className="landing-card-lift relative rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/60">
                <div className="flex items-center gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-950 text-xs font-bold text-white dark:bg-teal-300 dark:text-slate-950">
                    {index + 1}
                  </span>
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{step}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
