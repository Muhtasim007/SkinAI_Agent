"use client";

import { Activity, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { shouldShowSeverityConfidence } from "@/lib/severity-validation";
import { SafetyTriageBadge } from "./SafetyTriageBadge";
import { UploadedImageMetadata } from "./UserImageAttachmentCard";
import { ViewModeToggle } from "./ViewModeToggle";
import { ModelExplainabilityPanel } from "@/components/xai/ModelExplainabilityPanel";

export function LiveDiagnosticPanel({
  viewMode = "patient",
  onToggleViewMode,
  skinSummary,
  uploadMetadata,
  safetyTriage,
  imageFile,
  onGenerateReport,
}: {
  viewMode?: "patient" | "expert";
  onToggleViewMode?: (mode: "patient" | "expert") => void;
  skinSummary: Record<string, unknown> | null;
  uploadMetadata?: UploadedImageMetadata | null;
  safetyTriage?: Record<string, unknown> | null;
  imageFile?: File | null;
  onGenerateReport: () => void;
}) {
  const confidence = skinSummary?.confidence as Record<string, unknown> | undefined;

  // Surface inputQuality from uploadMetadata for XAI panel
  const uploadForXai = uploadMetadata
    ? { inputQuality: uploadMetadata.inputQuality }
    : null;

  return (
    <section className="space-y-4 border-b border-slate-200/70 p-4 dark:border-slate-800">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Activity className="h-4 w-4 text-teal-600 dark:text-teal-300" />
            Live Analysis Snapshot
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Non-diagnostic image-analysis summary</p>
        </div>
        <SafetyTriageBadge level={safetyTriage?.level} />
      </div>

      {onToggleViewMode && (
        <div className="flex items-center justify-between gap-2 border-t border-slate-200/50 pt-2 dark:border-slate-800/50">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">View Mode</span>
          <ViewModeToggle viewMode={viewMode} onChange={onToggleViewMode} />
        </div>
      )}

      {skinSummary ? (
        <div className="space-y-3">
          {viewMode === "patient" ? (
            <>
              <div className="rounded-xl border border-slate-200/70 bg-white/75 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60 flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Image accepted</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">Yes</span>
              </div>
              <div className="rounded-xl border border-slate-200/70 bg-white/75 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60 flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Quality status</span>
                <span className={`font-semibold uppercase ${
                  uploadMetadata?.inputQuality?.quality?.status === "PASS"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-amber-600 dark:text-amber-400"
                }`}>
                  {uploadMetadata?.inputQuality?.quality?.status ?? "PASS"}
                </span>
              </div>
              <Metric label="Estimated condition" value={String(skinSummary.condition ?? "unknown")} />
              <div className="rounded-xl border border-slate-200/70 bg-white/75 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60 flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Safety level</span>
                <SafetyTriageBadge level={safetyTriage?.level} />
              </div>
            </>
          ) : (
            <>
              <div className="rounded-xl border border-slate-200/70 bg-white/75 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60">
                <div className="font-medium">{uploadMetadata?.fileName ?? "No image file name available"}</div>
                <div className="text-slate-500 dark:text-slate-400">Analyzed image metadata only</div>
              </div>
              <Metric
                label="Skin type"
                value={String(skinSummary.type ?? "unknown")}
                confidence={skinSummary.type && skinSummary.type !== "unknown" ? confidence?.type : undefined}
              />
              <Metric
                label="Estimated condition"
                value={String(skinSummary.condition ?? "unknown")}
                confidence={skinSummary.condition && skinSummary.condition !== "unknown" ? confidence?.condition : undefined}
              />
              <Metric
                label="Acne severity"
                value={String(skinSummary.severity ?? "not applicable")}
                confidence={
                  shouldShowSeverityConfidence({
                    finalSeverity: skinSummary.severity,
                    confidence: confidence?.severity,
                    severityStatus: skinSummary.severity,
                  })
                    ? confidence?.severity
                    : undefined
                }
              />
              <Metric label="YOLO lesion count" value={String(skinSummary.yoloCount ?? "not available")} />
              <div className="flex flex-wrap gap-1">
                {Object.entries((skinSummary.apiSourceStatus as Record<string, unknown> | undefined) ?? {}).map(([key, value]) => (
                  <span key={key} className="rounded-full border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                    {key}: {String(value)}
                  </span>
                ))}
              </div>

              {/* XAI Panel — expert only */}
              <ModelExplainabilityPanel
                skinSummary={skinSummary}
                uploadMetadata={uploadForXai as Record<string, unknown> | null}
                safetyTriage={safetyTriage}
                imageFile={imageFile}
                viewMode={viewMode}
              />
            </>
          )}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-500 dark:border-slate-800">
          Run an image analysis to populate this snapshot.
        </p>
      )}
      <Button type="button" variant="outline" size="sm" onClick={onGenerateReport} disabled={!skinSummary}>
        <FileText className="h-4 w-4" />
        Generate non-diagnostic skincare report
      </Button>
    </section>
  );
}

function Metric({ label, value, confidence }: { label: string; value: string; confidence?: unknown }) {
  const pct = typeof confidence === "number" ? Math.max(0, Math.min(100, Math.round(confidence * 100))) : null;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="text-slate-500 dark:text-slate-400">{label}</span>
        <span className="font-medium">{value}</span>
      </div>
      {pct !== null ? (
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div className="h-full rounded-full bg-teal-500" style={{ width: `${pct}%` }} />
        </div>
      ) : null}
    </div>
  );
}
