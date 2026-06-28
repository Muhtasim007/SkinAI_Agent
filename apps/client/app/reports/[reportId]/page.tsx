"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, History, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReportDocumentView } from "@/components/chat/ReportDocumentView";
import { ReportPdfButton } from "@/components/chat/ReportPdfButton";
import { ViewModeToggle } from "@/components/chat/ViewModeToggle";
import { getReport, type ApiRecord } from "@/lib/backend";
import { ProtectedRoute } from "@/components/auth/AuthProvider";

export default function FullReportPage({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  return (
    <ProtectedRoute>
      <FullReportContent params={params} />
    </ProtectedRoute>
  );
}

function FullReportContent({
  params,
}: {
  params: Promise<{ reportId: string }>;
}) {
  const { reportId } = React.use(params);
  const [report, setReport] = React.useState<ApiRecord | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [viewMode, setViewMode] = React.useState<"patient" | "expert">("patient");

  React.useEffect(() => {
    const saved = localStorage.getItem("skinagent.analysisViewMode");
    if (saved === "patient" || saved === "expert") setViewMode(saved);
  }, []);

  const handleToggleViewMode = (mode: "patient" | "expert") => {
    setViewMode(mode);
    localStorage.setItem("skinagent.analysisViewMode", mode);
  };

  React.useEffect(() => {
    setLoading(true);
    setError(null);
    getReport(reportId)
      .then((json) => {
        setReport(json.report);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false));
  }, [reportId]);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.16),transparent_34%),linear-gradient(180deg,#f8fafc,#eef6f5)] p-4 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.14),transparent_34%),linear-gradient(180deg,#020617,#0f172a)] dark:text-slate-100 print:bg-white">
      <div className="mx-auto max-w-5xl space-y-4">
        <header className="sticky top-0 z-10 rounded-3xl border border-slate-200/70 bg-white/88 p-3 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/78 print:static print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold">Full Report Viewer</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Inspect structured report without downloading the PDF.</div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ViewModeToggle viewMode={viewMode} onChange={handleToggleViewMode} />
              <Link
                href="/chat"
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[0.8rem] font-medium transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Chat
              </Link>
              <Link
                href="/chat?panel=reports"
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[0.8rem] font-medium transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
              >
                <History className="h-4 w-4" />
                Report History
              </Link>
              <Button type="button" variant="outline" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print
              </Button>
              <ReportPdfButton reportId={reportId} />
            </div>
          </div>
        </header>

        {error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
            <p className="font-semibold">Could not load report</p>
            <p className="mt-1 text-xs opacity-80">{error}</p>
          </div>
        ) : null}

        {loading && !error ? (
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-3xl border border-slate-200 bg-slate-100/80 dark:border-slate-800 dark:bg-slate-900/60"
              />
            ))}
          </div>
        ) : null}

        {report && !loading ? (
          <ReportDocumentView report={report} viewMode={viewMode} />
        ) : null}
      </div>
    </main>
  );
}
