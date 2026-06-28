"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSkinJourney, type ApiRecord } from "@/lib/backend";
import { SkinJourneyTimeline } from "./SkinJourneyTimeline";
import { SkinJourneyMetricCards } from "./SkinJourneyMetricCards";
import { SkinJourneyCharts } from "./SkinJourneyCharts";

export function SkinJourneyDashboard() {
  const [reports, setReports] = React.useState<ApiRecord[]>([]);
  const [summary, setSummary] = React.useState<ApiRecord | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getSkinJourney();
      if (res.ok) {
        setReports(res.reports || []);
        setSummary(res.summary || null);
      } else {
        setError("Failed to fetch skin journey data.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 dark:bg-slate-950 text-slate-500">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-teal-600 dark:text-teal-400" />
          <span className="text-sm font-medium">Loading your skin journey timeline...</span>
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
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Skin Journey</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Track your estimated skin condition, severity, and product recommendations over time.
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
            <Button variant="outline" size="icon" onClick={loadData} className="rounded-full" title="Reload Timeline">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50/50 p-6 text-center text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-300">
            <p className="text-sm font-medium">{error}</p>
            <Button onClick={loadData} variant="outline" size="sm" className="mt-3 border-red-200 text-red-700 dark:border-red-800 dark:text-red-300 rounded-full">
              Try Again
            </Button>
          </div>
        ) : reports.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white/50 p-12 text-center dark:border-slate-800 dark:bg-slate-950/30">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No skin journey data yet. Generate at least two reports to see progress trends.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link href="/chat">
                <Button className="bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950 rounded-full text-xs">
                  Go to Chat & Analyze
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Warning banner */}
            <div className="rounded-2xl border border-amber-200/60 bg-amber-50/40 p-4 text-xs text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/25 dark:text-amber-300">
              <strong>Model-estimated progress:</strong> Changes may be affected by lighting, angle, image quality, and model uncertainty.
            </div>

            {/* Metric summary cards */}
            {summary && <SkinJourneyMetricCards summary={summary} />}

            {/* Trend charts */}
            {reports.length >= 2 && <SkinJourneyCharts reports={reports} />}

            {/* Timeline logs */}
            <section className="rounded-3xl border border-slate-200 bg-white/70 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/70">
              <h2 className="text-sm font-semibold mb-4">Historical Timeline Logs</h2>
              <SkinJourneyTimeline reports={reports} />
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
