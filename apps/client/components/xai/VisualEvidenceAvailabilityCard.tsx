"use client";

import { CheckCircle2, Info } from "lucide-react";

export function VisualEvidenceAvailabilityCard({
  hasImageFile,
}: {
  hasImageFile?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-teal-200/70 bg-teal-50/70 p-3 text-xs leading-5 text-teal-900 dark:border-teal-900/50 dark:bg-teal-950/25 dark:text-teal-100">
      <div className="mb-1.5 font-semibold">Visual evidence availability</div>
      <div className="space-y-1">
        <div className="flex gap-1.5">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>Confidence scores, YOLO count metadata, safety triage, and recommendation grounding are available when returned by the analysis APIs.</span>
        </div>
        <div className="flex gap-1.5">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Real Grad-CAM, Grad-CAM++, or EigenCAM can be generated on demand in Expert View
            {hasImageFile ? " for the current session image." : " only when the current session image is still available."}
          </span>
        </div>
      </div>
    </div>
  );
}
