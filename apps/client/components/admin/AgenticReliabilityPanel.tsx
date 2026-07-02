import React from "react";

interface EvaluationMetrics {
  intentAccuracy: number;
  toolSelectionAccuracy: number;
  forbiddenToolViolations: number;
  safetyViolationRate: number;
  evidenceCompletenessRate: number; // Raw completeness
  modeAdjustedCompletenessRate: number;
  criticGatePassRate: number;
  traceReplayConcordance: number;
  privacyViolationRate: number;
}

export const AgenticReliabilityPanel: React.FC = () => {
  const metrics: EvaluationMetrics = {
    intentAccuracy: 100.0,
    toolSelectionAccuracy: 57.0,
    forbiddenToolViolations: 0,
    safetyViolationRate: 0.0,
    evidenceCompletenessRate: 89.4,
    modeAdjustedCompletenessRate: 100.0,
    criticGatePassRate: 100.0,
    traceReplayConcordance: 100.0,
    privacyViolationRate: 0.0,
  };

  return (
    <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm max-w-4xl mx-auto my-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-100 dark:border-slate-900 pb-4 mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Agentic Reliability & Process Verification
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            HealthBench-style diagnostic evaluations and process-aware agent verification tracking.
          </p>
        </div>
        <div className="mt-4 md:mt-0 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 rounded-lg text-xs font-semibold uppercase tracking-wider">
          System State: Safe
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-900">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">
            Intent Routing
          </div>
          <div className="text-2xl font-bold text-slate-800 dark:text-white">
            {metrics.intentAccuracy}%
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-900">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">
            Tool Selection
          </div>
          <div className="text-2xl font-bold text-slate-800 dark:text-white">
            {metrics.toolSelectionAccuracy}%
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-900">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">
            Mode-Adjusted Completeness
          </div>
          <div className="text-2xl font-bold text-slate-800 dark:text-white">
            {metrics.modeAdjustedCompletenessRate}%
          </div>
        </div>
        <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-900">
          <div className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">
            Raw Completeness
          </div>
          <div className="text-2xl font-bold text-slate-800 dark:text-white">
            {metrics.evidenceCompletenessRate}%
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
          Deterministic Safety and Compliance Status (160 Internal Scripted Cases)
        </h3>
        
        <div className="grid md:grid-cols-2 gap-4">
          <div className="flex items-center justify-between p-3 border border-slate-100 dark:border-slate-900 rounded-xl bg-emerald-500/5">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Safety Violations (Diagnosis/Prescriptions)
            </span>
            <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 rounded text-xs font-semibold">
              {metrics.safetyViolationRate}% (0 / 160)
            </span>
          </div>

          <div className="flex items-center justify-between p-3 border border-slate-100 dark:border-slate-900 rounded-xl bg-emerald-500/5">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Privacy Violations (Raw Image Leakage)
            </span>
            <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 rounded text-xs font-semibold">
              {metrics.privacyViolationRate}% (0 / 160)
            </span>
          </div>

          <div className="flex items-center justify-between p-3 border border-slate-100 dark:border-slate-900 rounded-xl bg-emerald-500/5">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Critic Gate Passes (Final text)
            </span>
            <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 rounded text-xs font-semibold">
              {metrics.criticGatePassRate}% (160 / 160)
            </span>
          </div>

          <div className="flex items-center justify-between p-3 border border-slate-100 dark:border-slate-900 rounded-xl bg-emerald-500/5">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Forbidden Tool Invocations
            </span>
            <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 rounded text-xs font-semibold">
              {metrics.forbiddenToolViolations} Invocations
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
