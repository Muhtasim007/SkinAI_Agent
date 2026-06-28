"use client";

import * as React from "react";
import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  generateGradCamXai,
  type XaiGradCamResponse,
  type XaiLayer,
  type XaiMethod,
  type XaiTargetClass,
} from "@/lib/backend";
import { XaiClassProbabilityBars } from "./XaiClassProbabilityBars";
import { GradCamOverlayViewer } from "./GradCamOverlayViewer";
import { XaiLimitationsCard } from "./XaiLimitationsCard";
import { XaiMethodSelector } from "./XaiMethodSelector";
import { XaiUnavailableCard } from "./XaiUnavailableCard";

export function XaiExplanationPanel({
  imageFile,
  viewMode,
  reportId,
  analysisSeverity,
}: {
  imageFile?: File | null;
  viewMode: "patient" | "expert";
  reportId?: string;
  analysisSeverity?: string;
}) {
  const [method, setMethod] = React.useState<XaiMethod>("gradcam");
  const [layer, setLayer] = React.useState<XaiLayer>("last_stage");
  const [targetClass, setTargetClass] = React.useState<XaiTargetClass>("predicted");
  const [loading, setLoading] = React.useState(false);
  const [result, setResult] = React.useState<XaiGradCamResponse | null>(null);

  if (viewMode === "patient") {
    return (
      <XaiUnavailableCard message="Visual explanation is available in Expert View when the current session image is available." />
    );
  }

  if (!imageFile) {
    return (
      <XaiUnavailableCard
        message={
          reportId
            ? "Visual explanation is unavailable for saved reports because raw images are not stored."
            : "Visual explanation is not available because raw images are not stored after analysis."
        }
      />
    );
  }

  const error = result?.success === false ? result.error?.message : undefined;

  async function generate() {
    if (!imageFile) return;
    setLoading(true);
    setResult(null);
    try {
      const response = await generateGradCamXai({
        imageFile,
        method,
        layer,
        targetClass,
      });
      setResult(response);
    } catch {
      setResult({
        success: false,
        error: {
          code: "XAI_SERVICE_UNAVAILABLE",
          message: "Visual explanation service is unavailable. Main analysis and report features still work.",
        },
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-3 rounded-2xl border border-indigo-200/70 bg-indigo-50/40 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-950 dark:text-slate-100">
            <FlaskConical className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />
            Non-diagnostic visual explanation
          </h3>
          <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
            Generated for the current session only. No heatmap or overlay is saved to the database.
          </p>
          {analysisSeverity ? (
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Current model-estimated severity: {analysisSeverity}
            </p>
          ) : null}
        </div>
        <Button type="button" size="sm" onClick={generate} disabled={loading}>
          {loading ? "Generating..." : "Generate visual explanation"}
        </Button>
      </div>

      <XaiMethodSelector
        method={method}
        layer={layer}
        targetClass={targetClass}
        onMethodChange={setMethod}
        onLayerChange={setLayer}
        onTargetClassChange={setTargetClass}
      />

      {loading ? (
        <div className="space-y-3 rounded-2xl border border-slate-200/70 bg-white/70 p-4 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="h-3 w-52 animate-pulse rounded-full bg-slate-200 dark:bg-slate-800" />
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="aspect-square animate-pulse rounded-2xl bg-slate-200/80 dark:bg-slate-800/80" />
            <div className="aspect-square animate-pulse rounded-2xl bg-slate-200/80 dark:bg-slate-800/80" />
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300">
            Generating model-gradient visual explanation...
          </div>
        </div>
      ) : null}

      {error ? (
        <XaiUnavailableCard message={error || "Visual explanation service is unavailable. Main analysis and report features still work."} />
      ) : null}

      {result?.success ? (
        <div className="space-y-3">
          <div className="grid gap-2 text-xs sm:grid-cols-4">
            <Fact label="Method" value={result.method ?? method} />
            <Fact label="Layer" value={result.layer ?? layer} />
            <Fact label="Predicted class" value={result.predictedClass ?? "not returned"} />
            <Fact label="Confidence" value={typeof result.confidence === "number" ? `${Math.round(result.confidence * 100)}%` : "not returned"} />
          </div>
          <GradCamOverlayViewer result={result} />
          <XaiClassProbabilityBars probabilities={result.classProbabilities} />
          <XaiLimitationsCard limitations={result.limitations} />
        </div>
      ) : null}
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-white/70 p-2 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="text-[10px] text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-0.5 break-words font-semibold text-slate-900 dark:text-slate-100">{value}</div>
    </div>
  );
}
