"use client";

import { ExternalLink, Eye, FilePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReportPdfButton } from "./ReportPdfButton";
import { SafetyTriageBadge } from "./SafetyTriageBadge";

type Report = {
  reportId?: string;
  generatedAt?: string;
  reportHash?: string;
  inputQuality?: {
    qualityStatus?: string;
    qualityScore?: number;
  };
  skinAnalysisSummary?: {
    skinType?: string;
    estimatedCondition?: string;
    acneSeverity?: string;
    apiSourceStatus?: Record<string, unknown>;
  };
  safetyTriage?: { level?: string };
  recommendationGroundingSummary?: {
    hallucinationGuard?: string;
    safetyRecommendationGuard?: string;
    safetyRecommendationGuardReason?: string;
    fallbackReason?: string;
  };
};

type UploadMetadata = {
  inputQuality?: {
    quality?: {
      status?: string;
      score?: number;
    };
  };
};

function fmt(val: unknown, fallback = "—"): string {
  if (val === null || val === undefined || val === "") return fallback;
  return String(val);
}

function fmtDate(iso?: string): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function isReportableSkinSummary(skinSummary: Record<string, unknown> | null) {
  if (!skinSummary) return false;
  const hasUsefulValue =
    hasMeaningfulValue(skinSummary.type) ||
    hasMeaningfulValue(skinSummary.condition) ||
    hasMeaningfulValue(skinSummary.severity);
  if (!hasUsefulValue) return false;

  const apiStatus =
    skinSummary.apiSourceStatus && typeof skinSummary.apiSourceStatus === "object"
      ? (skinSummary.apiSourceStatus as Record<string, unknown>)
      : null;
  if (!apiStatus) return true;
  const statuses = Object.values(apiStatus).map((value) => String(value ?? "").toLowerCase());
  if (!statuses.length) return true;
  return statuses.some((status) => status === "success");
}

export function SkinReportCard({
  skinSummary,
  report,
  uploadMetadata,
  viewMode = "patient",
  onGenerateReport,
  onQuickLook,
  onOpenFullReport,
}: {
  skinSummary: Record<string, unknown> | null;
  report: Report | null;
  uploadMetadata?: UploadMetadata | null;
  viewMode?: "patient" | "expert";
  onGenerateReport: () => void;
  onQuickLook?: (reportId: string) => void;
  onOpenFullReport?: (reportId: string) => void;
}) {
  const canGenerate = isReportableSkinSummary(skinSummary);
  const hasIncompleteAnalysis = Boolean(skinSummary) && !canGenerate;
  const reportId = typeof report?.reportId === "string" ? report.reportId : undefined;
  const qualityStatus =
    report?.inputQuality?.qualityStatus ??
    uploadMetadata?.inputQuality?.quality?.status;
  const qualityScore =
    report?.inputQuality?.qualityScore ??
    uploadMetadata?.inputQuality?.quality?.score;
  const reportSkin = report?.skinAnalysisSummary;
  const skinType = reportSkin?.skinType ?? skinSummary?.type;
  const condition = reportSkin?.estimatedCondition ?? skinSummary?.condition;
  const severity = reportSkin?.acneSeverity ?? skinSummary?.severity;

  return (
    <section className="space-y-3 border-b border-slate-200/70 p-4 dark:border-slate-800">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Skincare Analysis Report</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {canGenerate
              ? "Non-diagnostic summary from last analysis"
              : "Upload an image and run skin analysis first"}
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onGenerateReport} disabled={!canGenerate}>
          <FilePlus className="h-4 w-4" />
          Generate
        </Button>
      </div>

      {!skinSummary ? (
        <p className="rounded-xl border border-dashed border-slate-200 p-4 text-xs leading-5 text-slate-500 dark:border-slate-800 dark:text-slate-400">
          No completed skin analysis selected yet.
          <br />
          Upload a facial image and run analysis to generate a report.
        </p>
      ) : hasIncompleteAnalysis ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          The last analysis did not produce enough usable visual results.
          <br />
          You can still review saved reports below, or upload a clearer image.
        </p>
      ) : (
        <dl className="grid gap-2 text-xs text-slate-600 dark:text-slate-400">
          {hasMeaningfulValue(skinSummary.type) ? (
            <SkinFact label="Skin type" value={fmt(skinSummary.type)} />
          ) : null}
          {hasMeaningfulValue(skinSummary.condition) ? (
            <SkinFact label="Estimated condition" value={fmt(skinSummary.condition)} />
          ) : null}
          {hasMeaningfulValue(skinSummary.severity) ? (
            <SkinFact label="Severity" value={fmt(skinSummary.severity)} />
          ) : null}
          {viewMode === "expert" && skinSummary.yoloCount !== undefined && skinSummary.yoloCount !== null ? (
            <SkinFact label="YOLO detections" value={fmt(skinSummary.yoloCount)} />
          ) : null}
          {viewMode === "expert" && skinSummary.apiSourceStatus && typeof skinSummary.apiSourceStatus === "object" ? (
            <SkinFact label="API source status" value={formatApiStatus(skinSummary.apiSourceStatus)} />
          ) : null}
        </dl>
      )}

      {report ? (
        <div className="space-y-2 rounded-2xl border border-teal-200/70 bg-white/75 p-3 text-xs shadow-sm dark:border-teal-900/50 dark:bg-slate-900/50">
          <div className="flex items-start justify-between gap-2">
            <div className="truncate font-medium text-teal-700 dark:text-teal-400">{fmt(report.reportId)}</div>
            <SafetyTriageBadge level={report.safetyTriage?.level} />
          </div>
          <div className="text-slate-500 dark:text-slate-400">Generated: {fmtDate(report.generatedAt)}</div>
          {hasMeaningfulValue(skinType) ? <div>Skin type: {fmt(skinType)}</div> : null}
          {hasMeaningfulValue(condition) ? <div>Estimated condition: {fmt(condition)}</div> : null}
          {hasMeaningfulValue(severity) ? <div>Severity: {fmt(severity)}</div> : null}
          {qualityStatus ? <div>Image quality status: {fmt(qualityStatus)}</div> : null}

          {viewMode === "expert" ? (
            <details className="rounded-xl border border-slate-200/50 bg-slate-50/60 p-2 dark:border-slate-800 dark:bg-slate-900/40">
              <summary className="cursor-pointer text-[11px] font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200">
                Technical details
              </summary>
              <div className="mt-2 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                {report.reportHash ? <div className="break-all">Report hash: {report.reportHash}</div> : null}
                <div>Hallucination guard: {fmt(report.recommendationGroundingSummary?.hallucinationGuard)}</div>
                <div>Safety recommendation guard: {fmt(report.recommendationGroundingSummary?.safetyRecommendationGuard)}</div>
                {report.recommendationGroundingSummary?.safetyRecommendationGuardReason ? (
                  <div>Safety reason: {report.recommendationGroundingSummary.safetyRecommendationGuardReason}</div>
                ) : null}
                {report.recommendationGroundingSummary?.fallbackReason ? (
                  <div>Fallback reason: {report.recommendationGroundingSummary.fallbackReason}</div>
                ) : null}
                {qualityScore !== undefined ? <div>Input quality score: {qualityScore}/100</div> : null}
                {reportSkin?.apiSourceStatus ? (
                  <div>API status: {formatApiStatus(reportSkin.apiSourceStatus)}</div>
                ) : null}
                <div>Trace availability: report generation trace stored when available</div>
              </div>
            </details>
          ) : null}

          <div className="flex flex-wrap gap-2 pt-1">
            {reportId && onQuickLook ? (
              <Button type="button" variant="outline" size="sm" onClick={() => onQuickLook(reportId)}>
                <Eye className="h-4 w-4" />
                Quick Look
              </Button>
            ) : null}
            {reportId && onOpenFullReport ? (
              <Button type="button" variant="outline" size="sm" onClick={() => onOpenFullReport(reportId)}>
                <ExternalLink className="h-4 w-4" />
                Open Full Report
              </Button>
            ) : null}
            <ReportPdfButton reportId={reportId} />
          </div>
        </div>
      ) : canGenerate ? (
        <p className="rounded-xl border border-dashed border-teal-200 p-3 text-xs text-teal-600 dark:border-teal-900/50 dark:text-teal-400">
          Analysis loaded. Click <strong>Generate</strong> to save a report.
        </p>
      ) : null}
    </section>
  );
}

function SkinFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-white/70 p-2.5 dark:border-slate-800 dark:bg-slate-900/50">
      <span className="font-medium text-slate-500 dark:text-slate-400">{label}: </span>
      <span className="text-slate-900 dark:text-slate-100">{value}</span>
    </div>
  );
}

function formatApiStatus(value: unknown): string {
  if (!value || typeof value !== "object") return "—";
  const status = value as Record<string, unknown>;
  const parts = [
    status.skinType ? `skin type: ${status.skinType}` : null,
    status.skinCondition ? `condition: ${status.skinCondition}` : null,
    status.acneSeverity ? `severity: ${status.acneSeverity}` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "—";
}

function hasMeaningfulValue(value: unknown) {
  if (value === null || value === undefined) return false;
  const normalized = String(value).trim().toLowerCase();
  if (!normalized) return false;
  return ![
    "unknown",
    "not available",
    "not_available",
    "not applicable",
    "not_applicable",
    "not_called",
    "failed",
    "error",
    "none",
    "null",
    "undefined",
  ].includes(normalized);
}
