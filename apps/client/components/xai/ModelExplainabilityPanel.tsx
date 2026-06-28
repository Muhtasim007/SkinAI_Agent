"use client";

import { Microscope } from "lucide-react";
import { ConfidenceBar, toPct } from "./ConfidenceBar";
import { RoutingExplanationCard } from "./RoutingExplanationCard";
import { VisualEvidenceAvailabilityCard } from "./VisualEvidenceAvailabilityCard";
import { YoloEvidencePanel } from "./YoloEvidencePanel";
import { XaiExplanationPanel } from "./XaiExplanationPanel";

export function ModelExplainabilityPanel({
  skinSummary,
  uploadMetadata,
  safetyTriage,
  imageFile,
  viewMode = "expert",
  reportId,
  savedReport = false,
}: {
  skinSummary: Record<string, unknown> | null;
  uploadMetadata?: Record<string, unknown> | null;
  safetyTriage?: Record<string, unknown> | null;
  imageFile?: File | null;
  viewMode?: "patient" | "expert";
  reportId?: string;
  savedReport?: boolean;
}) {
  if (!skinSummary) return null;

  const confidence = record(skinSummary.confidence);
  const routing = record(skinSummary.routing);
  const apiStatus = record(skinSummary.apiSourceStatus);
  const quality = record(uploadMetadata?.inputQuality);
  const qualityInner = record(quality?.quality);
  const qualityScore = quality?.qualityScore ?? quality?.score ?? qualityInner?.score;
  const qualityStatus = quality?.qualityStatus ?? quality?.status ?? qualityInner?.status;

  const skinType = stringValue(skinSummary.type) ?? stringValue(skinSummary.skinType);
  const condition = stringValue(skinSummary.condition) ?? stringValue(skinSummary.estimatedCondition);
  const severity = stringValue(skinSummary.severity) ?? stringValue(skinSummary.acneSeverity);
  const skinTypePct = toPct(confidence?.type ?? skinSummary.skinTypeConfidence);
  const conditionPct = toPct(confidence?.condition ?? skinSummary.conditionConfidence);
  const severityPct = toPct(confidence?.severity ?? skinSummary.severityConfidence);
  const yoloCount = skinSummary.yoloCount ?? skinSummary.yolo_count;
  const boxes = skinSummary.yoloBoxes ?? skinSummary.boundingBoxes ?? skinSummary.boxes;

  return (
    <section className="space-y-3 rounded-2xl border border-indigo-200/60 bg-indigo-50/40 p-4 dark:border-indigo-900/40 dark:bg-indigo-950/20">
      <div className="flex items-start gap-3">
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-200">
          <Microscope className="h-4 w-4" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-950 dark:text-slate-100">
            Model Explainability Summary
          </h2>
          <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
            Expert / Research View using available metadata and real on-demand visual explanation only.
          </p>
        </div>
      </div>

      <div className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <Fact label="Input validity" value={qualityStatus ? `Quality ${String(qualityStatus)}` : "Quality-controlled input"} />
        <Fact label="Quality score" value={typeof qualityScore === "number" ? `${qualityScore}/100` : "not available"} />
        <Fact label="Safety triage" value={String(safetyTriage?.level ?? "not determined")} />
        <Fact label="LLM / grounding" value="Available in report Expert View" />
      </div>

      <div className="space-y-2 rounded-2xl border border-slate-200/70 bg-white/70 p-3 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Confidence estimates</div>
        <ConfidenceBar label="Skin type confidence" value={skinType ?? "unknown"} valuePct={skinTypePct} />
        <ConfidenceBar label="Condition confidence" value={condition ?? "unknown"} valuePct={conditionPct} />
        <ConfidenceBar label="Acne severity confidence" value={severity ?? "not applicable"} valuePct={severityPct} />
        {skinTypePct === undefined && conditionPct === undefined && severityPct === undefined ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">No numeric confidence values were returned for this analysis.</p>
        ) : null}
      </div>

      <YoloEvidencePanel yoloCount={yoloCount} boxes={boxes} savedReport={savedReport} />
      <RoutingExplanationCard routing={routing} apiStatus={apiStatus} />
      <VisualEvidenceAvailabilityCard hasImageFile={Boolean(imageFile)} />
      <XaiExplanationPanel
        imageFile={imageFile}
        viewMode={viewMode}
        reportId={reportId}
        analysisSeverity={severity}
      />
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200/60 bg-white/70 p-2 dark:border-slate-800 dark:bg-slate-900/50">
      <div className="text-[10px] text-slate-400 dark:text-slate-500">{label}</div>
      <div className="mt-0.5 break-words text-xs font-semibold text-slate-800 dark:text-slate-200">
        {value}
      </div>
    </div>
  );
}

function record(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function stringValue(value: unknown) {
  return typeof value === "string" && value.trim() ? value : undefined;
}
