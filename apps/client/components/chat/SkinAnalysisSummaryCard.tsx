"use client";

import { UploadedImageMetadata, formatFileSize } from "./UserImageAttachmentCard";
import { SafetyTriageBadge } from "./SafetyTriageBadge";
import { shouldShowSeverityConfidence } from "@/lib/severity-validation";

export function SkinAnalysisSummaryCard({
  skinSummary,
  uploadMetadata,
  safetyTriage,
  viewMode = "patient",
}: {
  skinSummary: Record<string, unknown> | null;
  uploadMetadata?: UploadedImageMetadata | null;
  safetyTriage?: Record<string, unknown> | null;
  viewMode?: "patient" | "expert";
}) {
  if (!skinSummary) return null;
  const confidence = skinSummary.confidence as Record<string, unknown> | undefined;
  const apiSourceStatus = isRecord(skinSummary.apiSourceStatus) ? skinSummary.apiSourceStatus : undefined;
  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white/82 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/72">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Skin Analysis Summary</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Non-diagnostic, model-estimated results</p>
        </div>
        <SafetyTriageBadge level={safetyTriage?.level} />
      </div>
      <div className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <SummaryTile label="Analyzed image" value={uploadMetadata?.fileName ?? "not provided"} />
        <SummaryTile label="Image size" value={formatFileSize(uploadMetadata?.fileSize)} />
        <SummaryTile
          label="Skin type"
          value={String(skinSummary.type ?? "unknown")}
          meta={
            viewMode === "expert"
              ? (skinSummary.type && skinSummary.type !== "unknown" && confidence?.type !== undefined
                  ? formatConfidence(confidence.type)
                  : "confidence not available")
              : undefined
          }
        />
        <SummaryTile
          label="Estimated condition"
          value={String(skinSummary.condition ?? "unknown")}
          meta={
            viewMode === "expert"
              ? (skinSummary.condition && skinSummary.condition !== "unknown" && confidence?.condition !== undefined
                  ? formatConfidence(confidence.condition)
                  : "confidence not available")
              : undefined
          }
        />
        <SummaryTile
          label="Severity"
          value={String(skinSummary.severity ?? "not applicable")}
          meta={
            viewMode === "expert"
              ? (shouldShowSeverityConfidence({
                  finalSeverity: skinSummary.severity,
                  confidence: confidence?.severity,
                  severityStatus: skinSummary.severity,
                })
                  ? formatConfidence(confidence!.severity)
                  : "confidence not available")
              : undefined
          }
        />
        {viewMode === "expert" && (
          <>
            <SummaryTile label="YOLO count" value={String(skinSummary.yoloCount ?? "not applicable")} />
            <SummaryTile label="Skin API" value={String(apiSourceStatus?.skinType ?? "unknown")} />
            <SummaryTile label="Condition API" value={String(apiSourceStatus?.skinCondition ?? "unknown")} />
          </>
        )}
      </div>
      {viewMode === "expert" && (
        <details className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          <summary className="cursor-pointer">Developer details</summary>
          <pre className="mt-2 max-h-44 overflow-auto rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
            {JSON.stringify(
              {
                apiStatus: skinSummary.apiSourceStatus,
                failureReasons: skinSummary.visualFailureReasons,
                responseShapeKeys: skinSummary.rawResponseShape,
                routing: skinSummary.routing,
              },
              null,
              2,
            )}
          </pre>
        </details>
      )}
    </section>
  );
}

function formatConfidence(value: unknown) {
  return typeof value === "number" ? `${Math.round(value * 100)}%` : "unknown";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function SummaryTile({ label, value, meta }: { label: string; value: string; meta?: string }) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-white/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
      <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 break-words text-sm font-semibold text-slate-900 dark:text-slate-100">{value}</div>
      {meta ? <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{meta}</div> : null}
    </div>
  );
}
