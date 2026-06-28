"use client";

import * as React from "react";
import { Copy, ExternalLink, Printer, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReportPdfButton } from "./ReportPdfButton";
import { ReportDocumentView } from "./ReportDocumentView";
import { ViewModeToggle } from "./ViewModeToggle";
import { getReportTraces } from "@/lib/backend";
import { FeedbackWidget } from "../feedback/FeedbackWidget";
import { ModelExplainabilityPanel } from "@/components/xai/ModelExplainabilityPanel";

type ReportRecord = Record<string, unknown>;

export function ReportQuickLookModal({
  viewMode = "patient",
  onToggleViewMode,
  report,
  open,
  onClose,
  onOpenFullReport,
  xaiImageFile,
}: {
  viewMode?: "patient" | "expert";
  onToggleViewMode?: (mode: "patient" | "expert") => void;
  report: ReportRecord | null;
  open: boolean;
  onClose: () => void;
  onOpenFullReport?: (reportId: string) => void;
  xaiImageFile?: File | null;
}) {
  const tabs = viewMode === "expert"
    ? ["Summary", "Visual Analysis", "Products", "Routine", "Quality", "Grounding", "Trace", "Developer", "Privacy"]
    : ["Summary", "Visual Analysis", "Products", "Routine", "Privacy"];

  const [activeTab, setActiveTab] = React.useState<string>("Summary");
  const [traces, setTraces] = React.useState<Record<string, any>[] | null>(null);
  const [loadingTraces, setLoadingTraces] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      queueMicrotask(() => setActiveTab("Summary"));
    }
  }, [open]);

  React.useEffect(() => {
    if (!tabs.includes(activeTab)) {
      setActiveTab("Summary");
    }
  }, [viewMode, tabs, activeTab]);

  const reportId = typeof report?.reportId === "string" ? report.reportId : undefined;

  React.useEffect(() => {
    if (viewMode === "expert" && reportId && open) {
      setLoadingTraces(true);
      getReportTraces(reportId)
        .then((res) => {
          if (res.ok && res.traces) {
            setTraces(res.traces);
          } else {
            setTraces([]);
          }
        })
        .catch(() => setTraces([]))
        .finally(() => setLoadingTraces(false));
    } else {
      setTraces(null);
    }
  }, [viewMode, reportId, open]);

  React.useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [open, onClose]);

  if (!open || !report) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Report quick look">
      <div className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl border border-slate-200/80 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950 sm:rounded-3xl">
        <div className="sticky top-0 z-10 border-b border-slate-200/70 bg-white/92 p-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/92">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm font-semibold text-slate-950 dark:text-slate-100">Report Quick Look</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Inspect the clinical-style non-diagnostic report without downloading the PDF.</div>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              {onToggleViewMode && (
                <ViewModeToggle viewMode={viewMode} onChange={onToggleViewMode} />
              )}
              <ReportPdfButton reportId={reportId} />
              <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!reportId}
                onClick={() => {
                  if (!reportId) return;
                  navigator.clipboard?.writeText(reportId).catch(() => undefined);
                }}
              >
                <Copy className="h-4 w-4" />
                Copy ID
              </Button>
              {reportId && onOpenFullReport ? (
                <Button type="button" variant="outline" size="sm" onClick={() => onOpenFullReport(reportId)}>
                  <ExternalLink className="h-4 w-4" />
                  Open Full Report
                </Button>
              ) : null}
              <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Close report quick look">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <div className="mt-3 flex gap-1 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${activeTab === tab ? "border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-200" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"}`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-y-auto p-4 space-y-4">
          {activeTab === "Summary" ? (
            <>
              <ReportDocumentView report={report} compact viewMode={viewMode} xaiImageFile={xaiImageFile} savedReport={!xaiImageFile} />
              {reportId && (
                <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
                  <FeedbackWidget targetType="report" targetId={reportId} reportId={reportId} />
                </div>
              )}
            </>
          ) : null}
          {activeTab !== "Summary" ? (
            <ReportTab
              report={report}
              tab={activeTab}
              viewMode={viewMode}
              traces={traces}
              loadingTraces={loadingTraces}
              xaiImageFile={xaiImageFile}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ReportTab({
  report,
  tab,
  viewMode,
  traces,
  loadingTraces,
  xaiImageFile,
}: {
  report: ReportRecord;
  tab: string;
  viewMode: "patient" | "expert";
  traces: Record<string, any>[] | null;
  loadingTraces: boolean;
  xaiImageFile?: File | null;
}) {
  const skin = record(report.skinAnalysisSummary);
  const triage = record(report.safetyTriage);
  const grounding = record(report.recommendationGroundingSummary);
  const routine = record(report.routineGuidance);
  const privacy = record(report.privacy);
  const products = Array.isArray(report.selectedProductEvidence) ? report.selectedProductEvidence : [];

  if (tab === "Visual Analysis") {
    if (viewMode === "expert") {
      return (
        <ModelExplainabilityPanel
          skinSummary={skin ?? null}
          uploadMetadata={{ inputQuality: report.inputQuality }}
          safetyTriage={triage ?? null}
          imageFile={xaiImageFile}
          viewMode={viewMode}
          reportId={typeof report.reportId === "string" ? report.reportId : undefined}
          savedReport={!xaiImageFile}
        />
      );
    }
    return <PrettyJson title="Visual Analysis" value={{ skinAnalysisSummary: skin, safetyTriage: triage }} />;
  }
  if (tab === "Products") {
    return <PrettyJson title="Recommended Products" value={{ selectedProductEvidence: products }} />;
  }
  if (tab === "Routine") {
    return <PrettyJson title="Supportive Routine" value={{ routineGuidance: routine }} />;
  }
  if (tab === "Quality") {
    return <PrettyJson title="Image Quality / Input Validity" value={report.inputQuality} />;
  }
  if (tab === "Grounding") {
    return <PrettyJson title="Recommendation Grounding" value={{ recommendationGroundingSummary: grounding }} />;
  }
  if (tab === "Trace") {
    if (loadingTraces) {
      return (
        <section className="rounded-3xl border border-slate-200/70 bg-white/82 p-4 dark:border-slate-800 dark:bg-slate-950/70">
          <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">Agent Activity Traces</h2>
          <div className="mt-3 text-sm text-slate-500">Loading traces from API...</div>
        </section>
      );
    }
    if (!traces || traces.length === 0) {
      return (
        <section className="rounded-3xl border border-slate-200/70 bg-white/82 p-4 dark:border-slate-800 dark:bg-slate-950/70">
          <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">Agent Activity Traces</h2>
          <div className="mt-3 text-sm text-slate-500">No agent trace records found for this report.</div>
        </section>
      );
    }
    return (
      <div className="space-y-4">
        <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100 px-1">Agent Activity Traces ({traces.length})</h2>
        {traces.map((tr, idx) => (
          <PrettyJson key={tr._id as string ?? idx} title={`Trace - ${tr.action ?? "agent action"}`} value={tr} />
        ))}
      </div>
    );
  }
  if (tab === "Developer") {
    return <PrettyJson title="Raw Developer Report Data" value={report} />;
  }
  return <PrettyJson title="Privacy" value={{ privacy, disclaimer: report.disclaimer }} />;
}

function PrettyJson({ title, value }: { title: string; value: unknown }) {
  return (
    <section className="rounded-3xl border border-slate-200/70 bg-white/82 p-4 dark:border-slate-800 dark:bg-slate-950/70">
      <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">{title}</h2>
      <pre className="mt-3 max-h-[60vh] overflow-auto whitespace-pre-wrap rounded-2xl bg-slate-50 p-3 text-xs text-slate-700 dark:bg-slate-900 dark:text-slate-300">
        {JSON.stringify(value, null, 2)}
      </pre>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Developer/debug JSON remains collapsed in app views and is not included as a raw dump in the standard PDF.</p>
    </section>
  );
}

function record(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}
