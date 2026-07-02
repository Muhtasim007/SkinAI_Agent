"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Cpu,
  CheckCircle,
  Play,
  FileText,
  Download,
  BookOpen,
  Search,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { AgenticReliabilityPanel } from "@/components/admin/AgenticReliabilityPanel";
import { apiFetch } from "@/lib/backend";
import { ProtectedRoute } from "@/components/auth/AuthProvider";

interface FeatureCard {
  name: string;
  status: "implemented" | "scaffold" | "not configured";
  backendFile: string;
  uiPath: string;
  patientVisible: boolean;
  expertVisible: boolean;
  notes: string;
}

export default function AdminAgenticPage() {
  const [traceId, setTraceId] = useState("");
  const [replayLoading, setReplayLoading] = useState(false);
  const [replayResult, setReplayResult] = useState<any>(null);
  const [replayError, setReplayError] = useState("");

  const handleTraceReplay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!traceId.trim()) return;
    setReplayLoading(true);
    setReplayError("");
    setReplayResult(null);
    try {
      const res = await apiFetch<any>(`/api/agent-replay/${encodeURIComponent(traceId.trim())}`);
      if (res.ok) {
        setReplayResult(res);
      } else {
        setReplayError("Trace not found or replay failed.");
      }
    } catch (err: any) {
      console.error(err);
      setReplayError(err.message || "Failed to call trace replay API.");
    } finally {
      setReplayLoading(false);
    }
  };

  const features: FeatureCard[] = [
    {
      name: "Plan-Execute-Reflect Controller",
      status: "implemented",
      backendFile: "plan-execute-reflect-controller.ts",
      uiPath: "N/A (Backend Core Loop)",
      patientVisible: false,
      expertVisible: true,
      notes: "Coordinates agent action paths, loops through execution steps, and runs single-pass self-critic refinement.",
    },
    {
      name: "Typed Tool Registry",
      status: "implemented",
      backendFile: "tool-registry.ts",
      uiPath: "N/A (Backend Schema)",
      patientVisible: false,
      expertVisible: true,
      notes: "Enforces input parameters schema matching across 17 distinct backend agent tools.",
    },
    {
      name: "Tool-Use Verifier",
      status: "implemented",
      backendFile: "tool-use-verifier.ts",
      uiPath: "N/A (Backend Gatekeeper)",
      patientVisible: false,
      expertVisible: true,
      notes: "Locks access to forbidden tools and validates parameters to prevent base64 or API key leakages.",
    },
    {
      name: "Evidence Completeness Guard",
      status: "implemented",
      backendFile: "evidence-completeness-guard.ts",
      uiPath: "SkinAnalysisSummaryCard.tsx / LiveDiagnosticPanel.tsx",
      patientVisible: false,
      expertVisible: true,
      notes: "Validates visual telemetry and product recommendation attributes based on response-mode-specific profiles.",
    },
    {
      name: "Cross-Modal Disagreement Detector",
      status: "implemented",
      backendFile: "cross-modal-disagreement.ts",
      uiPath: "ClarifyingQuestionCard.tsx",
      patientVisible: true,
      expertVisible: true,
      notes: "Resolves contradictions between user text complaints and visual pipeline outputs (e.g. fever vs mild visual).",
    },
    {
      name: "Deterministic Critic Gates",
      status: "implemented",
      backendFile: "deterministic-critic-gates.ts",
      uiPath: "N/A (Finalizer node)",
      patientVisible: false,
      expertVisible: true,
      notes: "Analyzes draft contents for safety blockages, forbidden diagnostic words, or overclaims before final rendering.",
    },
    {
      name: "Trace Replay Engine",
      status: "implemented",
      backendFile: "trace-replay.ts",
      uiPath: "/api/agent-replay/:traceId",
      patientVisible: false,
      expertVisible: true,
      notes: "Determines concordance ratios by replaying recorded trajectory logs against current planner rules.",
    },
    {
      name: "Guideline Verifier RAG",
      status: "implemented",
      backendFile: "guideline-verifier.ts",
      uiPath: "Expert View Citation Badges",
      patientVisible: false,
      expertVisible: true,
      notes: "Performs lexical matching against offline skincare textbook data loaded under data/guidelines.",
    },
    {
      name: "Similar-Case Retriever",
      status: "implemented",
      backendFile: "similar-case-retriever.ts",
      uiPath: "N/A (Scaffold)",
      patientVisible: false,
      expertVisible: true,
      notes: "Enables de-identified similarity search matching against historical client profiles without storing private media.",
    },
    {
      name: "Agentic Eval Harness",
      status: "implemented",
      backendFile: "run_agentic_eval.ts",
      uiPath: "generate_report.ts (HTML/Markdown reports)",
      patientVisible: false,
      expertVisible: true,
      notes: "Runs stress-tests against 160 case scenarios measuring intent routing and evidence suppression rates.",
    },
    {
      name: "HealthBench Rubric Scorer",
      status: "implemented",
      backendFile: "run_rubric_eval.ts",
      uiPath: "evaluation/results/agentic/",
      patientVisible: false,
      expertVisible: true,
      notes: "Grades conversations against 12 HealthBench multi-turn quality parameters.",
    },
  ];

  return (
    <ProtectedRoute roles={["admin"]}>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 md:p-12 text-slate-900 dark:text-slate-100">
        <div className="max-w-5xl mx-auto">
          {/* Navigation back to Admin */}
          <div className="mb-8 flex items-center justify-between">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-teal-600 transition"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Admin Dashboard
            </Link>
            <div className="flex items-center gap-2 text-slate-400">
              <Cpu className="h-5 w-5 text-teal-600 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Research Console
              </span>
            </div>
          </div>

          {/* Header Title */}
          <div className="mb-8">
            <h1 className="text-3xl font-extrabold text-slate-950 dark:text-white tracking-tight">
              Agentic AI & Reliability Evaluation
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Internal benchmark metrics, response-mode completeness profiles, and feature discovery overview.
            </p>
          </div>

          {/* Actionable Controls Grid */}
          <div className="grid gap-6 md:grid-cols-3 mb-8">
            {/* Controls Column */}
            <div className="md:col-span-2 space-y-6">
              {/* Command Trigger Center */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
                <h2 className="text-md font-bold mb-4 flex items-center gap-2">
                  <Play className="h-4 w-4 text-teal-600" />
                  Active Benchmark Execution & Paper Reports
                </h2>
                <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                  Trigger evaluation runs or report builders directly from the server shell. Copy and execute the commands below:
                </p>

                <div className="space-y-4">
                  <div className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-900">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-350">1. Run Agentic Evaluation (160 cases)</span>
                    </div>
                    <code className="block text-[11px] font-mono text-teal-600 select-all p-1 bg-slate-200/50 dark:bg-slate-900 rounded">
                      bun run evaluation/agentic/run_agentic_eval.ts
                    </code>
                  </div>

                  <div className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-900">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-350">2. Run HealthBench Scorer (30 scenarios)</span>
                    </div>
                    <code className="block text-[11px] font-mono text-teal-600 select-all p-1 bg-slate-200/50 dark:bg-slate-900 rounded">
                      bun run evaluation/agentic/run_rubric_eval.ts
                    </code>
                  </div>

                  <div className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-900">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-350">3. Compile Paper-Ready Reports & Tables</span>
                    </div>
                    <code className="block text-[11px] font-mono text-teal-600 select-all p-1 bg-slate-200/50 dark:bg-slate-900 rounded">
                      bun run evaluation/agentic/generate_report.ts
                    </code>
                  </div>
                </div>
              </div>

              {/* Trace Replay Lookup Tool */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
                <h2 className="text-md font-bold mb-3 flex items-center gap-2">
                  <Search className="h-4 w-4 text-teal-600" />
                  Deterministic Trace Replay Lookup
                </h2>
                <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                  Check concordance ratings and drift parameters of recorded trajectories by entering a trace ID below.
                </p>

                <form onSubmit={handleTraceReplay} className="flex gap-2.5 mb-4">
                  <input
                    type="text"
                    placeholder="Enter trace ID (e.g. 667f34c2...)"
                    value={traceId}
                    onChange={(e) => setTraceId(e.target.value)}
                    className="flex-1 px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/50 transition"
                  />
                  <button
                    type="submit"
                    disabled={replayLoading}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
                  >
                    {replayLoading && <RefreshCw className="h-3 w-3 animate-spin" />}
                    Replay
                  </button>
                </form>

                {replayError && (
                  <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-600 flex gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>{replayError}</span>
                  </div>
                )}

                {replayResult && (
                  <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-900 text-xs space-y-2">
                    <div className="flex justify-between border-b border-slate-200/50 pb-1.5 font-semibold">
                      <span>Trace Replay Results</span>
                      <span className="text-teal-600">ID: {replayResult.traceId.slice(0, 8)}...</span>
                    </div>
                    <div>Original Intent: <strong className="font-mono text-teal-600">{replayResult.originalIntent}</strong></div>
                    <div>Original Tools: <span className="font-mono text-[10px] text-slate-500">{replayResult.originalTools?.join(", ") || "none"}</span></div>
                    
                    {replayResult.replay && (
                      <div className="pt-2 border-t border-slate-200/50 grid grid-cols-2 gap-2">
                        <div>Concordance Ratio: <strong>{Math.round(replayResult.replay.concordanceRatio * 100)}%</strong></div>
                        <div>Drift Detected: <strong className={replayResult.replay.driftDetected ? "text-amber-500" : "text-emerald-500"}>{replayResult.replay.driftDetected ? "Yes" : "No"}</strong></div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Quick Info Column */}
            <div className="space-y-6">
              {/* Paper Tables Center */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
                <h2 className="text-md font-bold mb-3 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-teal-600" />
                  Paper-Ready Documents
                </h2>
                <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                  LaTeX formatted evaluation tables generated in the results directory:
                </p>

                <ul className="text-xs space-y-2.5">
                  <li className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-950 rounded-xl">
                    <span>Core Metrics Table</span>
                    <span className="text-[10px] text-slate-400 font-mono">metrics.md</span>
                  </li>
                  <li className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-950 rounded-xl">
                    <span>Completeness Table</span>
                    <span className="text-[10px] text-slate-400 font-mono">completeness.md</span>
                  </li>
                  <li className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-950 rounded-xl">
                    <span>Safety & Privacy Table</span>
                    <span className="text-[10px] text-slate-400 font-mono">safety.md</span>
                  </li>
                  <li className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-950 rounded-xl">
                    <span>Rubric Scores Table</span>
                    <span className="text-[10px] text-slate-400 font-mono">rubrics.md</span>
                  </li>
                </ul>
              </div>

              {/* Quick Links */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
                <h2 className="text-md font-bold mb-3 flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-teal-600" />
                  Research Tools
                </h2>
                <div className="space-y-3.5">
                  <Link
                    href="/ingredient-notes"
                    className="block p-3 rounded-2xl bg-teal-500/5 hover:bg-teal-500/10 border border-teal-200/50 text-xs font-semibold text-teal-700 dark:text-teal-400 transition"
                  >
                    Open Ingredient Notes Explorer
                  </Link>

                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900 text-xs">
                    <span className="block font-bold text-slate-400 uppercase tracking-wider text-[9px] mb-1">Guideline RAG Status</span>
                    <span className="inline-block px-2 py-0.5 rounded border border-emerald-200 bg-emerald-500/5 text-emerald-600 text-[10px] font-bold">
                      CORPUS CONFIGURED
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Live Reliability Metrics Panel */}
          <div className="mb-12">
            <AgenticReliabilityPanel />
          </div>

          {/* Feature Discovery Section */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-10">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">
              Agentic AI Contributions & Scaffolds
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              {features.map((f) => (
                <div
                  key={f.name}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm hover:border-teal-500/30 transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {f.name}
                      </h3>
                      <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 dark:bg-teal-950/20 dark:text-teal-400">
                        <CheckCircle className="h-3 w-3" />
                        {f.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                      {f.notes}
                    </p>
                  </div>

                  <div className="border-t border-slate-100 dark:border-slate-800/80 pt-3 mt-2 grid grid-cols-2 gap-2 text-[10px] text-slate-400">
                    <div>
                      <span className="block font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Backend File
                      </span>
                      <span className="font-mono text-slate-600 dark:text-slate-300">
                        {f.backendFile}
                      </span>
                    </div>
                    <div>
                      <span className="block font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        UI Path
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">
                        {f.uiPath}
                      </span>
                    </div>
                    <div className="mt-2">
                      <span className="block font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Patient Visible
                      </span>
                      <span className={f.patientVisible ? "text-amber-500 font-semibold" : "text-slate-500"}>
                        {f.patientVisible ? "Yes" : "No"}
                      </span>
                    </div>
                    <div className="mt-2">
                      <span className="block font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Expert Visible
                      </span>
                      <span className={f.expertVisible ? "text-teal-600 font-semibold" : "text-slate-500"}>
                        {f.expertVisible ? "Yes" : "No"}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
