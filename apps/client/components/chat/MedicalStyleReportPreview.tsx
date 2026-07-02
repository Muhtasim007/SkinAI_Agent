"use client";

import { ExternalLink, Eye, FileText, History, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReportPdfButton } from "./ReportPdfButton";
import { SafetyTriageBadge } from "./SafetyTriageBadge";

function fmt(val: unknown, fallback = "\u2014"): string {
  if (val === null || val === undefined || val === "") return fallback;
  return String(val);
}

function fmtDate(iso?: string): string {
  if (!iso) return "\u2014";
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

export function MedicalStyleReportPreview({
  report,
  viewMode = "patient",
  onQuickLook,
  onOpenFullReport,
  onViewHistory,
}: {
  report: Record<string, unknown> | null;
  viewMode?: "patient" | "expert";
  onQuickLook?: (reportId: string) => void;
  onOpenFullReport?: (reportId: string) => void;
  onViewHistory?: () => void;
}) {
  if (!report) return null;
  const safetyTriage = report.safetyTriage as Record<string, unknown> | undefined;
  const upload = report.uploadMetadata as Record<string, unknown> | undefined;
  const grounding = report.recommendationGroundingSummary as Record<string, unknown> | undefined;
  const profile = grounding?.recommendationProfile as Record<string, unknown> | undefined;
  const products = Array.isArray(report.selectedProductEvidence)
    ? report.selectedProductEvidence
    : [];

  const safetyLevel = safetyTriage?.level;
  const hasReportId = typeof report.reportId === "string" && report.reportId.length > 0;
  const reportMode = typeof report.reportMode === "string" ? report.reportMode : "standard_visual_support_report";
  const isUncertainReport = reportMode === "uncertain_visual_support_report";

  let typeLabel = "Non-diagnostic visual support report";
  if (isUncertainReport) {
    typeLabel = "Conservative non-diagnostic support report";
  } else if (reportMode === "high_risk_escalation_report") {
    typeLabel = "High-risk safety escalation report";
  } else if (reportMode === "image_quality_retake_report") {
    typeLabel = "Image quality retake report";
  }

  return (
    <section className="rounded-2xl border border-teal-200/70 bg-white/86 p-4 shadow-sm shadow-teal-950/5 backdrop-blur dark:border-teal-900/50 dark:bg-slate-950/72">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold">Report generated</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Non-Diagnostic Skin Analysis &amp; Skincare Recommendation Report</p>
          </div>
        </div>
        <SafetyTriageBadge level={safetyLevel} />
      </div>

      <div className="grid gap-2 text-xs sm:grid-cols-2">
        {hasReportId ? <ReportFact label="Report ID" value={fmt(report.reportId)} /> : null}
        <ReportFact label="Type" value={typeLabel} />
        {isUncertainReport ? (
          <ReportFact label="Status" value="Generated from uncertain visual result" />
        ) : null}
        {report.generatedAt ? <ReportFact label="Generated" value={fmtDate(String(report.generatedAt))} /> : null}
        {safetyLevel ? <ReportFact label="Safety level" value={fmt(safetyLevel)} /> : null}
        {upload?.fileName ? <ReportFact label="Analyzed image" value={fmt(upload.fileName)} /> : null}
        {profile?.explanation ? <ReportFact label="Recommendation profile" value={fmt(profile.explanation)} /> : null}
        {products.length > 0 ? <ReportFact label="Products included" value={String(products.length)} /> : null}
        <ReportFact label="Image stored" value="No" />

        {/* Expert View Metadata */}
        {viewMode === "expert" && reportMode ? (
          <ReportFact label="Report Mode" value={String(reportMode)} />
        ) : null}
        {viewMode === "expert" && report.reportHash ? (
          <ReportFact label="Report Hash" value={String(report.reportHash)} />
        ) : null}
        {viewMode === "expert" && (report as any).visualPipelineProvider ? (
          <ReportFact label="Visual Provider" value={String((report as any).visualPipelineProvider)} />
        ) : null}
        {viewMode === "expert" && (report as any).selectiveDeferral?.reasonCodes?.length > 0 ? (
          <ReportFact label="Deferral Reasons" value={(report as any).selectiveDeferral.reasonCodes.join(", ")} />
        ) : null}
      </div>

      <p className="mt-3 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2 text-xs leading-5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        This report is non-diagnostic skincare guidance generated by an AI system and does not replace a dermatologist or licensed clinician.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {hasReportId && onQuickLook ? (
          <Button type="button" variant="outline" size="sm" onClick={() => onQuickLook(report.reportId as string)}>
            <Eye className="h-4 w-4" />
            Quick Look
          </Button>
        ) : null}
        <ReportPdfButton reportId={hasReportId ? (report.reportId as string) : undefined} />
        {hasReportId && onOpenFullReport ? (
          <Button type="button" variant="outline" size="sm" onClick={() => onOpenFullReport(report.reportId as string)}>
            <ExternalLink className="h-4 w-4" />
            Open Full Report
          </Button>
        ) : null}
        {onViewHistory ? (
          <Button type="button" variant="outline" size="sm" onClick={onViewHistory}>
            <History className="h-4 w-4" />
            View History
          </Button>
        ) : null}
      </div>
    </section>
  );
}

function ReportFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-white/70 p-2.5 dark:border-slate-800 dark:bg-slate-900/50">
      <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 break-words font-medium text-slate-900 dark:text-slate-100">{value}</div>
    </div>
  );
}
