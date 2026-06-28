"use client";

export function YoloEvidencePanel({
  yoloCount,
  boxes,
  savedReport,
}: {
  yoloCount?: unknown;
  boxes?: unknown;
  savedReport?: boolean;
}) {
  const hasBoxes = Array.isArray(boxes) && boxes.length > 0;
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-3 text-xs leading-5 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="font-semibold text-slate-900 dark:text-slate-100">Detector evidence</div>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <Fact label="YOLO lesion count" value={yoloCount === undefined || yoloCount === null ? "not available" : String(yoloCount)} />
        <Fact label="Detector localization" value={hasBoxes ? "available" : "not available"} />
      </div>
      {hasBoxes ? (
        <p className="mt-2 text-slate-500 dark:text-slate-400">
          Detector localization is available from real returned coordinates. Candidate regions should be interpreted only as non-diagnostic model evidence.
        </p>
      ) : (
        <p className="mt-2 text-slate-500 dark:text-slate-400">
          {savedReport
            ? "Bounding box overlay is not available for saved reports because raw images are not stored."
            : "YOLO detector localization is not available from the current API response. The current response provides summary metadata such as lesion count and confidence, but not pixel-level bounding boxes."}
        </p>
      )}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-slate-50/80 p-2 dark:border-slate-800 dark:bg-slate-950/40">
      <div className="text-[10px] text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">{value}</div>
    </div>
  );
}
