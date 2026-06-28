"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, Activity, Terminal, ShieldCheck, AlertCircle, AlertTriangle } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/AuthProvider";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { getAdminSystemHealth, type ApiRecord } from "@/lib/backend";

export default function AdminSystemHealthPage() {
  return (
    <ProtectedRoute roles={["admin"]}>
      <SystemHealthContent />
    </ProtectedRoute>
  );
}

function SystemHealthContent() {
  const [loading, setLoading] = React.useState(true);
  const [healthData, setHealthData] = React.useState<any>(null);
  const [expandedLogId, setExpandedLogId] = React.useState<string | null>(null);

  const fetchHealth = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminSystemHealth();
      if (res.ok) {
        setHealthData(res);
      } else {
        toast.error("Failed to fetch system health diagnostics.");
      }
    } catch (err) {
      toast.error("An error occurred while calling system health API.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchHealth();
  }, [fetchHealth]);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.06),transparent_40%),linear-gradient(180deg,#f8fafc,#eef6f5)] p-4 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.04),transparent_40%),linear-gradient(180deg,#020617,#0f172a)] dark:text-slate-100">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/60 bg-white/80 p-5 shadow-sm backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-teal-650 text-white shadow-lg dark:bg-teal-400 dark:text-slate-950">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">System Observability & Health</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Monitor MongoDB status, LLM diagnostics, rule-based fallback metrics, and inspect logged system events.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/admin">
              <Button variant="outline" size="sm" className="rounded-full">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Admin
              </Button>
            </Link>
            <Button
              variant="outline"
              size="icon"
              onClick={fetchHealth}
              className="rounded-full"
              title="Refresh"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {loading ? (
          <div className="flex h-64 items-center justify-center rounded-3xl border border-slate-200 bg-white/50 dark:border-slate-800 dark:bg-slate-950/30">
            <div className="flex flex-col items-center gap-2">
              <RefreshCw className="h-6 w-6 animate-spin text-teal-600" />
              <span className="text-xs text-slate-500">Retrieving system observability stats...</span>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Health Cards Row */}
            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-4">
              {/* Mongo connection card */}
              <div className="rounded-2xl border border-slate-200 bg-white/60 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/60">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Database Connection</span>
                <div className="mt-2 flex items-center gap-2">
                  <span className={`inline-block h-3.5 w-3.5 rounded-full ${
                    healthData.mongoStatus === "connected" ? "bg-emerald-500 animate-pulse" : "bg-red-500"
                  }`} />
                  <span className="text-sm font-extrabold tracking-tight capitalize">{healthData.mongoStatus}</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-2">MongoDB Cluster Mongoose replica-set</p>
              </div>

              {/* Errors count card */}
              <div className="rounded-2xl border border-slate-200 bg-white/60 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/60">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Error Events</span>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-2xl font-black">{healthData.stats?.errorCount ?? 0}</span>
                  <span className="text-[10px] text-slate-400">logged</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-2">Critical exceptions and network failures</p>
              </div>

              {/* Warnings count card */}
              <div className="rounded-2xl border border-slate-200 bg-white/60 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/60">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Warning Events</span>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-2xl font-black">{healthData.stats?.warningCount ?? 0}</span>
                  <span className="text-[10px] text-slate-400">logged</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-2">Gatekeeper check warnings and retries</p>
              </div>

              {/* Fallbacks count card */}
              <div className="rounded-2xl border border-slate-200 bg-white/60 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/60">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Fallback Triggers</span>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-2xl font-black">{healthData.stats?.fallbackCount ?? 0}</span>
                  <span className="text-[10px] text-slate-400">triggers</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-2">Rule-based backups and LLM fallbacks</p>
              </div>
            </div>

            {/* AI Diagnostics details card */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950 space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                AI Sandbox Diagnostics
              </h3>
              <div className="grid gap-4 grid-cols-1 md:grid-cols-2 text-xs">
                <div className="space-y-2 border-r border-slate-100 dark:border-slate-900 pr-4">
                  <div className="flex justify-between">
                    <span className="text-slate-400">OpenAI API Key Configured:</span>
                    <span className={`font-bold ${healthData.aiDiagnostics?.openaiKeyConfigured ? "text-emerald-600" : "text-red-500"}`}>
                      {healthData.aiDiagnostics?.openaiKeyConfigured ? "Yes" : "No"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Current AI Mode:</span>
                    <span className="font-semibold">{String(healthData.aiDiagnostics?.aiMode || "rule_based_fallback")}</span>
                  </div>
                </div>
                <div className="space-y-2 pl-0 md:pl-4">
                  <div className="flex justify-between">
                    <span className="text-slate-400">OpenAI Model Configured:</span>
                    <span className="font-mono font-semibold">{String(healthData.aiDiagnostics?.modelConfigured || "gpt-4o-mini")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">API Key Prefix:</span>
                    <span className="font-mono">{String(healthData.aiDiagnostics?.keyPrefix || "sk-... (not configured)")}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Logs Table / List */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950 space-y-3.5">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                <Terminal className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                Logged System Events (Last 100)
              </h3>

              {healthData.errorLogs?.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">No system events logged in database.</div>
              ) : (
                <div className="space-y-2">
                  {healthData.errorLogs.map((log: any) => {
                    const isExpanded = expandedLogId === log.id;
                    return (
                      <div
                        key={log.id}
                        className={`rounded-xl border p-3.5 transition-colors text-xs ${
                          log.eventType === "ERROR"
                            ? "bg-red-50/10 border-red-200/50 hover:bg-red-50/20 dark:border-red-950/20"
                            : log.eventType === "WARNING"
                            ? "bg-amber-50/10 border-amber-200/50 hover:bg-amber-50/20 dark:border-amber-950/20"
                            : "bg-slate-50/50 border-slate-200/50 hover:bg-slate-50/80 dark:border-slate-850 dark:bg-slate-900/10"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex gap-2.5 items-start">
                            <span className="mt-0.5shrink-0">
                              {log.eventType === "ERROR" ? (
                                <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                              ) : (
                                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                              )}
                            </span>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                                  log.eventType === "ERROR"
                                    ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                                    : "bg-amber-100 text-amber-700 dark:bg-amber-955 dark:text-amber-300"
                                }`}>
                                  {log.eventType}
                                </span>
                                <span className="font-semibold text-slate-800 dark:text-slate-200">{String(log.message)}</span>
                              </div>
                              <span className="text-[10px] text-slate-400 block mt-1">
                                Timestamp: {new Date(String(log.createdAt)).toLocaleString()}
                              </span>
                            </div>
                          </div>
                          {log.stack && (
                            <button
                              type="button"
                              onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                              className="text-[10px] font-bold text-teal-605 dark:text-teal-400 hover:underline shrink-0"
                            >
                              {isExpanded ? "Hide Trace" : "Show Trace"}
                            </button>
                          )}
                        </div>
                        {isExpanded && log.stack && (
                          <pre className="mt-3 overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-[10px] text-slate-300 leading-relaxed max-h-60">
                            {String(log.stack)}
                          </pre>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
