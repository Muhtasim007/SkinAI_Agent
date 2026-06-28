"use client";

import * as React from "react";
import {
  ArrowDownUp,
  ExternalLink,
  Eye,
  GitCompare,
  RefreshCcw,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReportPdfButton } from "./ReportPdfButton";
import { SafetyTriageBadge } from "./SafetyTriageBadge";

type ReportSummary = {
  reportId?: string;
  generatedAt?: string;
  reportHash?: string;
  uploadMetadata?: {
    fileName?: string;
  };
  skinAnalysisSummary?: {
    skinType?: string;
    estimatedCondition?: string;
    acneSeverity?: string;
    apiSourceStatus?: Record<string, unknown>;
  };
  inputQuality?: {
    qualityStatus?: string;
    qualityScore?: number;
  };
  safetyTriage?: { level?: string };
  recommendationGroundingSummary?: {
    mode?: string;
    hallucinationGuard?: string;
    safetyRecommendationGuard?: string;
    safetyRecommendationGuardReason?: string;
    fallbackReason?: string;
  };
  selectedProductEvidence?: unknown[];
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

export function ReportHistoryPanel({
  reports,
  trends,
  comparison,
  onRefresh,
  onQuickLook,
  onOpenFullReport,
  onCompareReports,
  viewMode: externalViewMode,
}: {
  reports: ReportSummary[];
  trends?: Record<string, unknown> | null;
  comparison?: Record<string, unknown> | null;
  onRefresh: () => void;
  onQuickLook?: (reportId: string) => void;
  onOpenFullReport?: (reportId: string) => void;
  onCompareReports?: (leftReportId: string, rightReportId: string) => void;
  viewMode?: "patient" | "expert";
}) {
  const [query, setQuery] = React.useState("");
  const [safetyFilter, setSafetyFilter] = React.useState("ALL");
  const [sortMode, setSortMode] = React.useState<"newest" | "oldest" | "high-risk">("newest");
  const [storedViewMode, setStoredViewMode] = React.useState<"patient" | "expert">(() => {
    if (typeof window === "undefined") return "patient";
    const saved = window.localStorage.getItem("skinagent.analysisViewMode");
    return saved === "patient" || saved === "expert" ? saved : "patient";
  });
  const viewMode = externalViewMode ?? storedViewMode;

  // Read view mode from localStorage (shared with chat page)
  React.useEffect(() => {
    if (externalViewMode) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === "skinagent.analysisViewMode") {
        if (e.newValue === "patient" || e.newValue === "expert") setStoredViewMode(e.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [externalViewMode]);

  const filtered = reports
    .filter((report) => {
      const haystack = [
        report.reportId,
        report.uploadMetadata?.fileName,
        report.skinAnalysisSummary?.skinType,
        report.skinAnalysisSummary?.estimatedCondition,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      const matchesQuery = !query.trim() || haystack.includes(query.toLowerCase());
      const matchesSafety =
        safetyFilter === "ALL" || report.safetyTriage?.level === safetyFilter;
      return matchesQuery && matchesSafety;
    })
    .sort((a, b) => sortReports(a, b, sortMode));

  const compareable = filtered.filter((report) => Boolean(report.reportId)).slice(0, 2);

  return (
    <section className="space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Report History</h2>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onRefresh}
          title="Refresh report history"
        >
          <RefreshCcw className="h-4 w-4" />
        </Button>
      </div>

      {/* Search */}
      <label className="flex items-center gap-2 rounded-xl border border-slate-200/70 bg-white/80 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900/60">
        <Search className="h-3.5 w-3.5 text-slate-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search report ID or image file"
          className="min-w-0 flex-1 bg-transparent outline-none"
        />
      </label>

      {/* Sort + Compare */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            setSortMode(
              sortMode === "newest" ? "oldest" : sortMode === "oldest" ? "high-risk" : "newest",
            )
          }
        >
          <ArrowDownUp className="h-4 w-4" />
          {sortMode === "newest"
            ? "Newest first"
            : sortMode === "oldest"
              ? "Oldest first"
              : "High-risk first"}
        </Button>
        {onCompareReports && compareable.length === 2 ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              onCompareReports(
                String(compareable[0].reportId),
                String(compareable[1].reportId),
              )
            }
          >
            <GitCompare className="h-4 w-4" />
            Compare Top 2
          </Button>
        ) : null}
      </div>

      {/* Safety filter pills */}
      <div className="flex flex-wrap gap-1">
        {["ALL", "LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"].map((level) => (
          <button
            key={level}
            type="button"
            onClick={() => setSafetyFilter(level)}
            className={`rounded-full border px-2 py-1 text-[11px] transition ${
              safetyFilter === level
                ? "border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-200"
                : "border-slate-200 bg-white/70 text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400"
            }`}
          >
            {level}
          </button>
        ))}
      </div>

      {/* View mode indicator */}
      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="font-medium">
          {viewMode === "expert" ? "Expert View" : "Patient View"}
        </span>
        <span className="opacity-60">— toggle in chat to switch</span>
      </div>

      <TrendSummary trends={trends} comparison={comparison} />

      {filtered.length ? (
        <div className="space-y-2">
          {filtered.map((report, index) => (
            <ReportCard
              key={report.reportId ?? index}
              report={report}
              viewMode={viewMode}
              onQuickLook={onQuickLook}
              onOpenFullReport={onOpenFullReport}
            />
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          No reports in database history.
        </p>
      )}
    </section>
  );
}

function ReportCard({
  report,
  viewMode,
  onQuickLook,
  onOpenFullReport,
}: {
  report: ReportSummary;
  viewMode: "patient" | "expert";
  onQuickLook?: (reportId: string) => void;
  onOpenFullReport?: (reportId: string) => void;
}) {
  return (
    <div className="space-y-2 rounded-2xl border border-slate-200/70 bg-white/78 p-3 text-xs shadow-sm dark:border-slate-800 dark:bg-slate-950/60">
      {/* Header: report ID + safety badge */}
      <div className="flex items-start justify-between gap-2">
        <div className="truncate font-medium text-slate-900 dark:text-slate-100">
          {fmt(report.reportId)}
        </div>
        <SafetyTriageBadge level={report.safetyTriage?.level} />
      </div>

      {/* Date */}
      <div className="text-slate-500 dark:text-slate-400">
        {fmtDate(report.generatedAt)}
      </div>

      {/* Patient-visible analysis fields */}
      {report.skinAnalysisSummary?.skinType ? (
        <div>Skin type: {report.skinAnalysisSummary.skinType}</div>
      ) : null}
      {report.skinAnalysisSummary?.estimatedCondition ? (
        <div>Estimated condition: {report.skinAnalysisSummary.estimatedCondition}</div>
      ) : null}
      {report.skinAnalysisSummary?.acneSeverity ? (
        <div>Severity: {report.skinAnalysisSummary.acneSeverity}</div>
      ) : null}
      {report.inputQuality?.qualityStatus ? (
        <div>Image quality status: {report.inputQuality.qualityStatus}</div>
      ) : null}

      {/* Expert-only fields — collapsible */}
      {viewMode === "expert" ? (
        <details className="rounded-xl border border-slate-200/50 bg-slate-50/60 p-2 dark:border-slate-800 dark:bg-slate-900/40">
          <summary className="cursor-pointer text-[11px] font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200">
            Technical details
          </summary>
          <div className="mt-2 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            {report.recommendationGroundingSummary?.mode ? (
              <div>Recommendation mode: {report.recommendationGroundingSummary.mode}</div>
            ) : null}
            {report.uploadMetadata?.fileName ? (
              <div>Image file: {report.uploadMetadata.fileName}</div>
            ) : null}
            {report.selectedProductEvidence !== undefined ? (
              <div>Products included: {report.selectedProductEvidence?.length ?? 0}</div>
            ) : null}
            <div>
              Hallucination guard:{" "}
              {fmt(report.recommendationGroundingSummary?.hallucinationGuard)}
            </div>
            <div>
              Safety recommendation guard:{" "}
              {fmt(report.recommendationGroundingSummary?.safetyRecommendationGuard)}
            </div>
            {report.recommendationGroundingSummary?.safetyRecommendationGuardReason ? (
              <div>
                Safety reason:{" "}
                {report.recommendationGroundingSummary.safetyRecommendationGuardReason}
              </div>
            ) : null}
            {report.recommendationGroundingSummary?.fallbackReason ? (
              <div>
                Fallback reason: {report.recommendationGroundingSummary.fallbackReason}
              </div>
            ) : null}
            {report.reportHash ? (
              <div className="break-all">Report hash: {report.reportHash}</div>
            ) : null}
            {report.inputQuality?.qualityScore !== undefined ? (
              <div>Input quality score: {report.inputQuality.qualityScore}/100</div>
            ) : null}
            {report.skinAnalysisSummary?.apiSourceStatus ? (
              <div>API status: {formatApiStatus(report.skinAnalysisSummary.apiSourceStatus)}</div>
            ) : null}
            <div>Trace availability: available from Quick Look in Expert View</div>
          </div>
        </details>
      ) : null}

      {/* Action buttons — always visible */}
      <div className="flex flex-wrap gap-2 pt-1">
        {report.reportId && onQuickLook ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onQuickLook(report.reportId as string)}
          >
            <Eye className="h-4 w-4" />
            Quick Look
          </Button>
        ) : null}
        {report.reportId && onOpenFullReport ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenFullReport(report.reportId as string)}
          >
            <ExternalLink className="h-4 w-4" />
            Open Full Report
          </Button>
        ) : null}
        <ReportPdfButton reportId={report.reportId} />
      </div>
    </div>
  );
}

function sortReports(
  a: ReportSummary,
  b: ReportSummary,
  mode: "newest" | "oldest" | "high-risk",
) {
  if (mode === "high-risk")
    return riskScore(b.safetyTriage?.level) - riskScore(a.safetyTriage?.level);
  const at = a.generatedAt ? new Date(a.generatedAt).getTime() : 0;
  const bt = b.generatedAt ? new Date(b.generatedAt).getTime() : 0;
  return mode === "oldest" ? at - bt : bt - at;
}

function riskScore(level?: string) {
  if (level === "HIGH_RISK") return 4;
  if (level === "UNCERTAIN") return 3;
  if (level === "MODERATE_RISK") return 2;
  if (level === "LOW_RISK") return 1;
  return 0;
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

function TrendSummary({
  trends,
  comparison,
}: {
  trends?: Record<string, unknown> | null;
  comparison?: Record<string, unknown> | null;
}) {
  const trendReports = Array.isArray(trends?.reports) ? trends.reports : [];
  return (
    <div className="space-y-2 rounded-2xl border border-slate-200/70 bg-white/78 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
      <div className="font-medium">Model-estimated trend summary</div>
      <p className="text-slate-500 dark:text-slate-400">
        {typeof trends?.note === "string"
          ? trends.note
          : "Differences may reflect lighting, angle, image quality, or model uncertainty."}
      </p>
      {trendReports.length ? (
        <div className="space-y-1">
          {trendReports.slice(0, 5).map((item, index) => {
            const row =
              item && typeof item === "object" ? (item as Record<string, unknown>) : {};
            return (
              <div
                key={`${String(row.reportId ?? index)}`}
                className="rounded-xl bg-slate-50 p-2 dark:bg-slate-900"
              >
                {String(row.generatedAt ?? "unknown date")} —{" "}
                {String(row.condition ?? "unknown")} —{" "}
                {String(row.safetyTriage ?? "unknown")}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-slate-500 dark:text-slate-400">
          Generate more reports to populate trends.
        </p>
      )}
      {comparison ? (
        <details className="rounded-xl border border-slate-200/70 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-900">
          <summary className="cursor-pointer font-medium">Latest comparison</summary>
          <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap text-[11px]">
            {JSON.stringify(comparison, null, 2)}
          </pre>
        </details>
      ) : null}
    </div>
  );
}
