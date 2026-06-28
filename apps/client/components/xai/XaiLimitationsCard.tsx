"use client";

export function XaiLimitationsCard({ limitations }: { limitations?: string[] }) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-slate-50/80 p-3 text-xs leading-5 text-slate-700 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300">
      <div className="font-semibold text-slate-900 dark:text-slate-100">Visual explanation limits</div>
      <ul className="mt-2 space-y-1">
        <li>- This Grad-CAM overlay is a model-gradient visualization for the acne severity CNN branch.</li>
        <li>- It highlights spatial patterns that influenced the model branch prediction.</li>
        <li>- It is not lesion segmentation and does not replace a dermatologist or licensed clinician.</li>
        <li>- Results may be affected by image quality, preprocessing, and model uncertainty.</li>
        {(limitations ?? []).map((item) => (
          <li key={item}>- {item}</li>
        ))}
      </ul>
    </div>
  );
}
