"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type AssistantStage =
  | "thinking"
  | "preparing"
  | "checking_quality"
  | "quality_warning"
  | "visual_analysis"
  | "safety_check"
  | "product_search"
  | "report_generation"
  | "finalizing"
  | "recovering";

export type AssistantThinkingIndicatorProps = {
  stage: AssistantStage;
  viewMode: "patient" | "expert";
  detail?: string;
};

const PATIENT_STAGE_LABELS: Record<AssistantStage, string> = {
  thinking: "Thinking...",
  preparing: "Preparing your request...",
  checking_quality: "Checking image quality...",
  quality_warning: "Image quality has warnings. Preparing conservative guidance...",
  visual_analysis: "Running non-diagnostic visual analysis...",
  safety_check: "Applying safety checks...",
  product_search: "Searching suitable products...",
  report_generation: "Preparing your report...",
  finalizing: "Finalizing response...",
  recovering: "Restoring saved response..."
};

const EXPERT_STAGE_LABELS: Record<AssistantStage, string> = {
  thinking: "Thinking (Planning nodes)...",
  preparing: "Preparing conversation telemetry context...",
  checking_quality: "Running FaceGatekeeper input check...",
  quality_warning: "FaceGatekeeper returned quality WARNING status. Initiating safe policy fallback...",
  visual_analysis: "Running visual pipeline & Evidential deep severity model...",
  safety_check: "Running safety rules & Triaging risks...",
  product_search: "Querying product database & ranking recommendations...",
  report_generation: "Creating mongodb report payload...",
  finalizing: "Formulating final composer output...",
  recovering: "Executing SSE stream interruption recovery handler..."
};

export function AssistantThinkingIndicator({
  stage,
  viewMode,
  detail,
}: AssistantThinkingIndicatorProps) {
  const label = viewMode === "expert" ? EXPERT_STAGE_LABELS[stage] : PATIENT_STAGE_LABELS[stage];
  
  return (
    <div 
      className="flex flex-col gap-2 p-1"
      aria-live="polite"
    >
      <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
        <div className="relative flex h-2.5 w-2.5 items-center justify-center">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-75 dark:bg-teal-500"></span>
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-teal-500"></span>
        </div>
        <span className="font-medium animate-pulse">{label}</span>
      </div>
      
      <div className="flex items-center gap-1 pl-5">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 dark:bg-slate-600" style={{ animationDelay: "0ms" }}></span>
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 dark:bg-slate-600" style={{ animationDelay: "150ms" }}></span>
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 dark:bg-slate-600" style={{ animationDelay: "300ms" }}></span>
      </div>

      {detail && viewMode === "expert" && (
        <div className="mt-1 pl-5 text-[10px] font-mono text-slate-400 dark:text-slate-500">
          Trace detail: {detail}
        </div>
      )}
    </div>
  );
}
