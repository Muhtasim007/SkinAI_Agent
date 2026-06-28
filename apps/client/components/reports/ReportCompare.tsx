"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { ArrowLeft, RefreshCw, Scale, ArrowRightLeft, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getReports, compareReports, type ApiRecord } from "@/lib/backend";
import { ReportCompareSelector } from "./ReportCompareSelector";
import { ReportCompareTable } from "./ReportCompareTable";

export function ReportCompare() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const initialLeft = searchParams.get("left") || "";
  const initialRight = searchParams.get("right") || "";

  const [reports, setReports] = React.useState<ApiRecord[]>([]);
  const [leftReportId, setLeftReportId] = React.useState<string>(initialLeft);
  const [rightReportId, setRightReportId] = React.useState<string>(initialRight);
  const [comparison, setComparison] = React.useState<ApiRecord | null>(null);

  const [activeTab, setActiveTab] = React.useState<"metadata" | "visual">("metadata");

  const [loadingList, setLoadingList] = React.useState(true);
  const [loadingCompare, setLoadingCompare] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Load report list
  const loadReportList = React.useCallback(async () => {
    setLoadingList(true);
    setError(null);
    try {
      const res = await getReports();
      if (res.ok) {
        setReports(res.reports || []);
      } else {
        setError("Failed to fetch reports list.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setLoadingList(false);
    }
  }, []);

  React.useEffect(() => {
    loadReportList();
  }, [loadReportList]);

  // Load comparison data
  const loadComparison = React.useCallback(async () => {
    if (!leftReportId || !rightReportId) {
      setComparison(null);
      return;
    }
    setLoadingCompare(true);
    setError(null);
    try {
      const res = await compareReports(leftReportId, rightReportId);
      if (res.ok) {
        setComparison(res.comparison || null);
        // Sync URL query params
        const params = new URLSearchParams();
        params.set("left", leftReportId);
        params.set("right", rightReportId);
        router.replace(`/reports/compare?${params.toString()}`);
      } else {
        setError("Failed to generate report comparison.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setLoadingCompare(false);
    }
  }, [leftReportId, rightReportId, router]);

  React.useEffect(() => {
    loadComparison();
  }, [loadComparison]);

  const handleSwap = () => {
    const temp = leftReportId;
    setLeftReportId(rightReportId);
    setRightReportId(temp);
  };

  const handleClear = () => {
    setLeftReportId("");
    setRightReportId("");
    setComparison(null);
    router.replace("/reports/compare");
  };

  if (loadingList) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 dark:bg-slate-950 text-slate-500">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-teal-600 dark:text-teal-400" />
          <span className="text-sm font-medium">Loading reports list...</span>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.08),transparent_40%),linear-gradient(180deg,#f8fafc,#eef6f5)] p-4 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.06),transparent_40%),linear-gradient(180deg,#020617,#0f172a)] dark:text-slate-100">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/60 bg-white/80 p-5 shadow-sm backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-teal-600 text-white shadow-lg shadow-teal-600/25 dark:bg-teal-400 dark:text-slate-950">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Report Compare</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Compare two skin analysis reports side-by-side to track changes.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/chat">
              <Button variant="outline" size="sm" className="rounded-full">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Chat
              </Button>
            </Link>
            <Button
              variant="outline"
              size="icon"
              onClick={loadReportList}
              className="rounded-full"
              title="Refresh list"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {error && (
          <div className="rounded-3xl border border-red-200 bg-red-50/50 p-6 text-center text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-300">
            <p className="text-sm font-medium">{error}</p>
            <Button
              onClick={loadReportList}
              variant="outline"
              size="sm"
              className="mt-3 border-red-200 text-red-700 dark:border-red-800 dark:text-red-300 rounded-full"
            >
              Try Again
            </Button>
          </div>
        )}

        {/* Selection Area */}
        <section className="rounded-3xl border border-slate-200 bg-white/70 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/70">
          <div className="flex flex-col md:flex-row items-end justify-between gap-4">
            <div className="flex-1 w-full">
              <ReportCompareSelector
                label="Report A (Before)"
                reports={reports}
                selectedId={leftReportId}
                onChange={setLeftReportId}
                excludeId={rightReportId}
              />
            </div>
            <div className="flex justify-center py-2">
              <Button
                variant="outline"
                size="icon"
                onClick={handleSwap}
                disabled={!leftReportId && !rightReportId}
                className="rounded-full h-10 w-10 border-slate-200 dark:border-slate-800"
                title="Swap Reports"
              >
                <ArrowRightLeft className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex-1 w-full">
              <ReportCompareSelector
                label="Report B (After)"
                reports={reports}
                selectedId={rightReportId}
                onChange={setRightReportId}
                excludeId={leftReportId}
              />
            </div>
          </div>
          {(leftReportId || rightReportId) && (
            <div className="mt-4 flex justify-end">
              <Button variant="ghost" size="sm" onClick={handleClear} className="text-xs text-slate-500">
                Clear Selection
              </Button>
            </div>
          )}
        </section>

        {/* Main Compare Workspace */}
        {loadingCompare ? (
          <div className="flex h-64 items-center justify-center rounded-3xl border border-slate-200 bg-white/50 dark:border-slate-800 dark:bg-slate-950/30">
            <div className="flex flex-col items-center gap-2">
              <RefreshCw className="h-6 w-6 animate-spin text-teal-600" />
              <span className="text-xs text-slate-500">Loading comparison details...</span>
            </div>
          </div>
        ) : comparison ? (
          <div className="space-y-6">
            {/* Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab("metadata")}
                className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
                  activeTab === "metadata"
                    ? "border-teal-650 text-teal-600 dark:border-teal-400 dark:text-teal-400"
                    : "border-transparent text-slate-400 hover:text-slate-650 dark:hover:text-slate-200"
                }`}
              >
                Metadata Comparison
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("visual")}
                className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
                  activeTab === "visual"
                    ? "border-teal-650 text-teal-600 dark:border-teal-400 dark:text-teal-400"
                    : "border-transparent text-slate-400 hover:text-slate-650 dark:hover:text-slate-200"
                }`}
              >
                Visual Comparison
              </button>
            </div>

            {activeTab === "metadata" ? (
              <div className="space-y-6">
                {/* Warning disclaimer */}
                <div className="rounded-2xl border border-amber-200/60 bg-amber-50/40 p-4 text-xs text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/25 dark:text-amber-300">
                  <strong>Model-estimated comparison:</strong> {String(comparison.note || "Differences may reflect lighting, angle, image quality, or model uncertainty.")}
                </div>

                {/* Side by side comparison table */}
                <ReportCompareTable comparison={comparison as any} />
              </div>
            ) : (
              <div className="space-y-6">
                <div className="rounded-3xl border border-amber-200 bg-amber-50/40 p-6 text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-200">
                  <div className="flex gap-3">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                    <div className="space-y-2">
                      <h3 className="text-sm font-semibold">Visual image comparison is unavailable</h3>
                      <p className="text-xs leading-5">
                        Saved reports do not store raw images, object URLs, face crops, local paths, or base64 image data.
                        Report Compare uses stored metadata only, so side-by-side image overlays are intentionally disabled.
                      </p>
                      <p className="text-xs leading-5">
                        Model-estimated changes may be affected by lighting, angle, image quality, and model uncertainty.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white/50 p-16 text-center dark:border-slate-800 dark:bg-slate-950/30">
            <Scale className="mx-auto h-10 w-10 text-slate-400 mb-3" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
              Select Reports to Compare
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Please choose two distinct reports from the dropdown menus above to compare their estimated skin parameters and recommendations.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
