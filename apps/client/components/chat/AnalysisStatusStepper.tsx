"use client";

import { CheckCircle2, Circle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { SafetyTriageBadge } from "./SafetyTriageBadge";

type StepStatus = "pending" | "running" | "success" | "fallback" | "failed";

const steps = [
  "Preparing privacy-safe image metadata",
  "Calling skin type API",
  "Calling skin condition API",
  "Checking acne severity routing",
  "Computing safety triage",
  "Searching database products",
  "Applying safety pre-filter",
  "Running LLM-grounded selection",
  "Validating hallucination guard",
  "Applying safety recommendation guard",
  "Saving report/recommendation metadata",
];

export function AnalysisStatusStepper({
  active,
  complete,
  safetyTriage,
}: {
  active: boolean;
  complete: boolean;
  safetyTriage?: Record<string, unknown> | null;
}) {
  if (!active && !complete) return null;
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white/82 p-4 text-xs shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/70">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold">Agent workflow</div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Analysis, safety, database grounding, and guards</div>
        </div>
        <SafetyTriageBadge level={safetyTriage?.level} />
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {steps.map((step, index) => {
          const status: StepStatus = complete ? "success" : active && index < 8 ? "running" : "pending";
          const isSafetyStep = step.toLowerCase().includes("safety") || step.toLowerCase().includes("triage");
          return (
            <div
              key={step}
              className={cn(
                "flex items-start gap-2 rounded-xl border border-transparent px-2 py-1.5",
                isSafetyStep && "border-amber-200/70 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/20",
              )}
            >
              {status === "success" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600" />
              ) : status === "running" ? (
                <Loader2 className="mt-0.5 h-4 w-4 animate-spin text-teal-600 dark:text-teal-300" />
              ) : (
                <Circle className="mt-0.5 h-4 w-4 text-slate-400" />
              )}
              <span className={cn(status === "pending" && "text-slate-500 dark:text-slate-400")}>{step}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
