"use client";

const probabilities = [
  ["Mild", 34],
  ["Moderate", 48],
  ["Severe", 15],
  ["Very Severe", 3],
];

export function XaiPreviewSection() {
  return (
    <section id="xai" className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-teal-700 dark:text-teal-300">Expert View Explainability</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-normal text-slate-950 dark:text-white sm:text-4xl">
            Real model-gradient visualizations when the current image is available
          </h2>
          <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
            When a current session image is available, Expert View can request real model-gradient visualizations from the XAI service. Saved reports do not regenerate overlays because raw images are not stored.
          </p>
          <p className="mt-4 inline-flex rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
            Illustrative preview — not a real analysis result
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white/75 p-4 shadow-2xl shadow-slate-900/10 backdrop-blur dark:border-slate-800 dark:bg-slate-950/60">
          <div className="grid gap-3 sm:grid-cols-3">
            {["Grad-CAM", "Last stage", "Predicted"].map((item) => (
              <div key={item} className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
                {item}
              </div>
            ))}
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 dark:border-slate-800">
              <div className="border-b border-white/10 px-3 py-2 text-xs font-semibold text-white">Heatmap</div>
              <div className="landing-heatmap h-64" />
            </div>
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
              <div className="border-b border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-800 dark:text-slate-100">Overlay</div>
              <div className="landing-overlay h-64" />
            </div>
          </div>
          <div className="mt-4 space-y-2 rounded-2xl border border-slate-200 bg-white/80 p-3 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Class probabilities</div>
            {probabilities.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[5rem_1fr_2.5rem] items-center gap-2 text-xs">
                <span className="text-slate-500 dark:text-slate-400">{label}</span>
                <span className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <span className="block h-full rounded-full bg-teal-500" style={{ width: `${value}%` }} />
                </span>
                <span className="text-right font-semibold text-slate-700 dark:text-slate-200">{value}%</span>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/25 dark:text-amber-200">
            Limitations: model-gradient visualization can be affected by capture quality, preprocessing, and model uncertainty. It does not replace a dermatologist or licensed clinician.
          </div>
        </div>
      </div>
    </section>
  );
}
