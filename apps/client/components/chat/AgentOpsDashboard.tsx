import * as React from "react";
import { BACKEND_URL } from "@/lib/backend";
import { Button } from "@/components/ui/button";
import { EvaluationMetricCards } from "../admin/EvaluationMetricCards";
import { SafetyDistributionChart } from "../admin/SafetyDistributionChart";
import { QualityDistributionChart } from "../admin/QualityDistributionChart";

type OpsRecord = Record<string, unknown>;

export function AgentOpsDashboard({
  metrics,
  recentAgentRuns,
  recentSafetyEvents,
  recentEvaluationLogs,
}: {
  metrics: OpsRecord | null;
  recentAgentRuns: OpsRecord[];
  recentSafetyEvents: OpsRecord[];
  recentEvaluationLogs: OpsRecord[];
}) {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.16),transparent_34%),linear-gradient(180deg,#f8fafc,#eef6f5)] p-4 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.14),transparent_34%),linear-gradient(180deg,#020617,#0f172a)] dark:text-slate-100">
      <div className="mx-auto max-w-6xl space-y-5">
        <header className="rounded-3xl border border-slate-200/70 bg-white/80 p-5 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/72">
          <h1 className="text-2xl font-semibold">AgentOps Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Journal/demo-safe operational metrics for the AI skincare assistant. No raw image data or hidden prompts are shown.
          </p>
        </header>
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Metric label="Total reports" value={metrics?.totalReports} />
          <Metric label="Total users" value={metrics?.totalUsers} />
          <Metric label="Catalog count" value={metrics?.catalogCount} />
          <Metric label="Total recommendations" value={metrics?.totalRecommendations} />
          <Metric label="LLM used rate" value={suffix(metrics?.llmUsedRate, "%")} />
          <Metric label="Fallback rate" value={suffix(metrics?.fallbackRate, "%")} />
          <Metric label="Hallucination guard pass" value={suffix(metrics?.hallucinationGuardPassRate, "%")} />
          <Metric label="Average run duration" value={suffix(metrics?.averageRunDurationMs, " ms")} />
          <Metric label="Total orders" value={metrics?.totalOrders} />
          <Metric label="Add-to-cart count" value={metrics?.productAddToCartCount} />
          <Metric label="High-risk cases" value={metrics?.highRiskCasesCount} />
          <Metric label="Uncertain cases" value={metrics?.uncertainCasesCount} />
          <Metric label="Safety passed" value={record(metrics?.safetyGuardCounts)?.passed} />
          <Metric label="Safety fallback/block" value={`${String(record(metrics?.safetyGuardCounts)?.fallbackUsed ?? 0)} / ${String(record(metrics?.safetyGuardCounts)?.blocked ?? 0)}`} />
        </section>

        {/* Evaluation Metric Cards */}
        <EvaluationMetricCards metrics={metrics} />

        {/* Distributions */}
        <div className="grid gap-4 md:grid-cols-2">
          <SafetyDistributionChart metrics={metrics} />
          <QualityDistributionChart metrics={metrics} />
        </div>

        {metrics?.qualityStats ? (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">Face Gatekeeper v2 Analytics</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Metric label="Total face uploads" value={record(metrics.qualityStats)?.totalUploads} />
              <Metric label="Accepted uploads" value={record(metrics.qualityStats)?.acceptedUploads} />
              <Metric label="Rejected uploads" value={record(metrics.qualityStats)?.rejectedUploads} />
              <Metric label="Warning uploads" value={record(metrics.qualityStats)?.warningUploads} />
              <Metric label="Average quality score" value={suffix(record(metrics.qualityStats)?.averageQualityScore, "/100")} />
              <Metric label="Blur warning count" value={record(metrics.qualityStats)?.blurWarningCount} />
              <Metric label="Low-light warning count" value={record(metrics.qualityStats)?.lowLightWarningCount} />
              <Metric label="Multi-face rejections" value={record(metrics.qualityStats)?.multiFaceRejectionCount} />
              <Metric label="No-face rejections" value={record(metrics.qualityStats)?.noFaceRejectionCount} />
              <div className="col-span-1 sm:col-span-2 lg:col-span-3 rounded-3xl border border-slate-200/70 bg-white/80 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/72 flex flex-col justify-center">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Common Quality Warnings</div>
                <div className="mt-2 text-sm font-medium text-teal-600 dark:text-teal-400">{String(record(metrics.qualityStats)?.commonWarnings || "None")}</div>
              </div>
            </div>
          </section>
        ) : null}

        <Table title="Recent agent runs" rows={recentAgentRuns} columns={["traceId", "intent", "finalStatus", "createdAt"]} />
        <Table title="Recent safety guard events" rows={recentSafetyEvents} columns={["groundingId", "mode", "llmUsed", "hallucinationGuard", "safetyRecommendationGuard", "fallbackReason"]} />
        <Table title="Recent evaluation logs" rows={recentEvaluationLogs} columns={["scenario", "feature", "status", "notes", "createdAt"]} />

        {/* Research Export Section */}
        <section className="rounded-3xl border border-slate-200 bg-white/70 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/70">
          <div>
            <h3 className="text-sm font-semibold">Research Data Export</h3>
            <p className="text-[10px] text-slate-500">
              Download anonymized operational datasets for research review. Exports are anonymized and exclude raw images, personal identifiers, API keys, and hidden prompts.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <a href={`${BACKEND_URL}/api/research/export/reports.csv`} download>
              <Button variant="outline" size="sm" className="rounded-full text-xs">
                Download Reports CSV
              </Button>
            </a>
            <a href={`${BACKEND_URL}/api/research/export/recommendations.csv`} download>
              <Button variant="outline" size="sm" className="rounded-full text-xs">
                Download Recommendations CSV
              </Button>
            </a>
            <a href={`${BACKEND_URL}/api/research/export/feedback.csv`} download>
              <Button variant="outline" size="sm" className="rounded-full text-xs">
                Download Feedback CSV
              </Button>
            </a>
            <a href={`${BACKEND_URL}/api/research/export/agent-runs.csv`} download>
              <Button variant="outline" size="sm" className="rounded-full text-xs">
                Download Agent Runs CSV
              </Button>
            </a>
            <a href={`${BACKEND_URL}/api/research/export/all.zip`} download>
              <Button className="bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950 rounded-full text-xs">
                Download All ZIP
              </Button>
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: unknown }) {
  return (
    <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/72">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-2 text-2xl font-semibold">{String(value ?? 0)}</div>
    </div>
  );
}

function Table({ title, rows, columns }: { title: string; rows: OpsRecord[]; columns: string[] }) {
  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200/70 bg-white/80 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/72">
      <div className="border-b border-slate-200/70 p-4 text-sm font-semibold dark:border-slate-800">{title}</div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900 dark:text-slate-400">
            <tr>
              {columns.map((column) => (
                <th key={column} className="px-3 py-2 font-semibold">{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length ? rows.map((row, index) => (
              <tr key={`${title}-${index}`} className="border-t border-slate-200/70 dark:border-slate-800">
                {columns.map((column) => (
                  <td key={column} className="max-w-xs px-3 py-2 align-top">
                    <span className="line-clamp-3 break-words">{format(row[column])}</span>
                  </td>
                ))}
              </tr>
            )) : (
              <tr>
                <td colSpan={columns.length} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">No records yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function record(value: unknown): OpsRecord | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as OpsRecord) : undefined;
}

function suffix(value: unknown, unit: string) {
  return value === undefined || value === null ? `0${unit}` : `${String(value)}${unit}`;
}

function format(value: unknown) {
  if (value === undefined || value === null) return "none";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value);
}
