"use client";

import type { ReactNode } from "react";
import { BadgeCheck, FileText, ShieldCheck } from "lucide-react";
import { SafetyTriageBadge } from "./SafetyTriageBadge";
import { ModelExplainabilityPanel } from "@/components/xai/ModelExplainabilityPanel";

type ReportRecord = Record<string, unknown>;

export function ReportDocumentView({
  report,
  compact = false,
  viewMode = "patient",
  xaiImageFile,
  savedReport = true,
}: {
  report: ReportRecord;
  compact?: boolean;
  viewMode?: "patient" | "expert";
  xaiImageFile?: File | null;
  savedReport?: boolean;
}) {
  const upload = record(report.uploadMetadata);
  const skin = record(report.skinAnalysisSummary);
  const triage = record(report.safetyTriage);
  const grounding = record(report.recommendationGroundingSummary);
  const profile = record(grounding?.recommendationProfile);
  const ranking = record(grounding?.rankingMetadata);
  const routine = record(report.routineGuidance);
  const explainability = record(report.uncertaintyAndExplainability);
  const privacy = record(report.privacy);
  const q = record(report.inputQuality);
  const products = listRecords(report.selectedProductEvidence);
  const personalizationUsed = grounding?.personalizationUsed === true;

  return (
    <article className="space-y-5 text-sm text-slate-700 dark:text-slate-300">
      <section className="rounded-3xl border border-slate-200/70 bg-white/82 shadow-sm dark:border-slate-800 dark:bg-slate-950/70">
        <div className="flex flex-col gap-4 border-b border-slate-200/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950">
              <BadgeCheck className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-lg font-bold text-slate-950 dark:text-slate-100">
                Skincare AI Analysis Report
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Report ID: {text(report.reportId, "not generated")}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 text-xs text-slate-500 dark:text-slate-400">
            <div>Generated: {formatDate(report.createdAt)}</div>
            <div className="flex gap-2">
              <span>Version: v2.0.0</span>
              <span>Hash: {text(report.reportHash, "unknown")}</span>
            </div>
          </div>
        </div>
        <div className="grid gap-3 p-4 sm:grid-cols-3">
          <Fact label="Account scope" value="Current authenticated account" />
          <Fact label="Conversation ID" value={text(report.conversationId, "not linked")} />
          <Fact label="Analysis source" value="Uploaded facial image metadata" />
        </div>
      </section>

      <Section title="Uploaded Image Metadata">
        <div className="grid gap-3 sm:grid-cols-3">
          <Fact label="File name" value={text(upload?.fileName, "not provided")} />
          <Fact label="File type" value={text(upload?.mimeType, "not provided")} />
          <Fact label="File size" value={formatFileSize(upload?.fileSize)} />
          <Fact label="Upload timestamp" value={formatDate(upload?.uploadTimestamp)} />
          <Fact label="Image stored" value="No" />
          <Fact label="Raw image/base64/object URL/face crop stored" value="No" />
          <Fact label="Frontend storage status" value={text(upload?.frontendStorageStatus, "unknown")} />
        </div>
      </Section>

      {viewMode === "expert" && (
        <Section title="Image Quality / Input Validity">
          <div className="grid gap-3 sm:grid-cols-3">
            <Fact label="Face detected" value={q?.faceDetected !== undefined ? (q.faceDetected ? "Yes" : "No") : "Not available"} />
            <Fact label="Single face" value={q?.singleFace !== undefined ? (q.singleFace ? "Yes" : (q.faceCount !== undefined && Number(q.faceCount) > 1 ? "No (Multiple faces)" : "No")) : "Not available"} />
            <Fact label="Image quality status" value={q?.qualityStatus ? String(q.qualityStatus) : "Not available"} />
            <Fact label="Quality score" value={q?.qualityScore !== undefined ? `${q.qualityScore}/100` : "Not available"} />
            <Fact label="Lighting" value={q?.brightnessScore !== undefined ? (Number(q.brightnessScore) < 45 ? "Too dark" : (Number(q.brightnessScore) > 220 ? "Too bright" : "Acceptable")) : "Not available"} />
            <Fact label="Blur/sharpness" value={q?.blurScore !== undefined ? (Number(q.blurScore) < 40 ? "Blur warning" : "Acceptable") : "Not available"} />
            <Fact label="Face size" value={q?.faceSizeRatio !== undefined ? (Number(q.faceSizeRatio) < 0.12 ? "Too small" : "Sufficient") : "Not available"} />
            <Fact label="Centeredness" value={q?.centerednessScore !== undefined ? (Number(q.centerednessScore) < 60 ? "Off-center" : "Good") : "Not available"} />
            <Fact label="Warnings" value={q?.warnings ? (Array.isArray(q.warnings) && q.warnings.length > 0 ? q.warnings.join(", ") : "None") : "Not available"} />
            <Fact label="Recapture advice" value={q?.retakeAdvice ? (Array.isArray(q.retakeAdvice) && q.retakeAdvice.length > 0 ? q.retakeAdvice.join(". ") : "Not required") : "Not available"} />
          </div>
        </Section>
      )}

      <Section title="Visual Analysis Summary">
        <div className="overflow-hidden rounded-2xl border border-slate-200/70 dark:border-slate-800">
          <div className={`grid bg-slate-50 text-xs font-semibold text-slate-600 dark:bg-slate-900 dark:text-slate-300 ${viewMode === "expert" ? "grid-cols-4" : "grid-cols-3"}`}>
            <Cell>Parameter</Cell>
            <Cell>Model-estimated value</Cell>
            {viewMode === "expert" && <Cell>Confidence / count</Cell>}
            <Cell>Interpretation</Cell>
          </div>
          <ReportRow label="Skin type" value={text(skin?.skinType, "unknown")} confidence={percent(skin?.skinTypeConfidence)} note="Used for skincare personalization" viewMode={viewMode} />
          <ReportRow label="Estimated condition" value={text(skin?.estimatedCondition, "unknown")} confidence={percent(skin?.conditionConfidence)} note="Non-diagnostic image signal" viewMode={viewMode} />
          <ReportRow label="Acne severity" value={text(skin?.acneSeverity, "not applicable")} confidence={percent(skin?.severityConfidence)} note="Used for safety triage when relevant" viewMode={viewMode} />
          {viewMode === "expert" && (
            <ReportRow label="YOLO lesion count" value={text(skin?.yoloCount, "not applicable")} confidence="count evidence" note="Model-estimated lesion evidence" viewMode={viewMode} />
          )}
        </div>
        {viewMode === "expert" && (
          <details className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
            <summary className="cursor-pointer font-medium">Developer details</summary>
            <pre className="mt-2 max-h-52 overflow-auto whitespace-pre-wrap rounded-xl bg-white p-3 dark:bg-slate-950">
              {JSON.stringify(
                {
                  apiSourceStatus: skin?.apiSourceStatus,
                  visualFailureReasons: skin?.visualFailureReasons,
                  routing: skin?.routing,
                },
                null,
                2,
              )}
            </pre>
          </details>
        )}
      </Section>

      <Section title="Visual Explanation">
        {viewMode === "patient" ? (
          <p className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3 text-xs leading-5 text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300">
            Visual explanation is available in Expert View when the current session image is available.
          </p>
        ) : (
          <ModelExplainabilityPanel
            skinSummary={skin ?? null}
            uploadMetadata={{ inputQuality: q }}
            safetyTriage={triage ?? null}
            imageFile={xaiImageFile}
            viewMode={viewMode}
            reportId={typeof report.reportId === "string" ? report.reportId : undefined}
            savedReport={savedReport}
          />
        )}
      </Section>

      <Section title="Safety Triage">
        <div className="rounded-2xl border border-slate-200/70 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="font-semibold text-slate-950 dark:text-slate-100">Safety level</div>
            <SafetyTriageBadge level={triage?.level} />
          </div>
          <p className="text-sm leading-6">{triageText(text(triage?.level, "unknown"))}</p>
          <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
            <Fact label="Reasons" value={joinList(triage?.reasons)} />
            <Fact label="Safety rules triggered" value={joinList(triage?.safetyRulesTriggered)} />
            <Fact label="Consultation-first" value={triage?.consultationFirst === true ? "Yes" : "No"} />
          </div>
        </div>
      </Section>

      {viewMode === "expert" && (
        <Section title="Recommendation Grounding and Safety Verification">
          <div className="grid gap-3 sm:grid-cols-2">
            <Fact label="Recommendation mode" value={text(grounding?.mode, "unknown")} />
            <Fact label="Product source" value={text(grounding?.productSource, "database")} />
            <Fact label="LLM attempted" value={yesNo(grounding?.llmAttempted)} />
            <Fact label="LLM used" value={yesNo(grounding?.llmUsed)} />
            <Fact label="LLM failure reason" value={text(grounding?.llmFailureReason, "none")} />
            <Fact label="Database used" value={yesNo(grounding?.databaseUsed)} />
            <Fact label="Candidate product count" value={text(grounding?.candidateProductCount, "0")} />
            <Fact label="Hallucination guard" value={text(grounding?.hallucinationGuard, "unknown")} />
            <Fact label="Safety recommendation guard" value={text(grounding?.safetyRecommendationGuard, "unknown")} />
            <Fact label="Fallback reason" value={text(grounding?.fallbackReason, "none")} />
            <Fact label="Recommendation profile" value={text(profile?.explanation, "not available")} />
            <Fact label="Ranking strategy" value={text(ranking?.strategy, "not available")} />
          </div>
        </Section>
      )}

      {personalizationUsed ? (
        <Section title="Personalization Used">
          <div className="grid gap-3 sm:grid-cols-2">
            <Fact label="Personalization active" value="Yes" />
            <Fact label="Preference matched" value={joinList(grounding?.personalizationExplanation)} />
          </div>
        </Section>
      ) : null}

      <Section title="Recommended Supportive Products">
        {products.length ? (
          <div className="grid gap-3">
            {products.map((product) => (
              <div key={text(product.productId, text(product.slug, "product"))} className="rounded-2xl border border-slate-200/70 bg-white/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="font-semibold text-slate-950 dark:text-slate-100">{text(product.name, "Product")}</div>
                    {viewMode === "expert" && (
                      <div className="break-all text-xs text-slate-500 dark:text-slate-400">{text(product.slug, text(product.productId, "database product"))}</div>
                    )}
                  </div>
                  <div className="text-sm font-semibold">${text(product.price, "0")}</div>
                </div>
                <div className="mt-2 grid gap-2 text-xs sm:grid-cols-3">
                  <Fact label="Category" value={text(product.category, "database product")} />
                  <Fact label="Routine role" value={routineRole(product)} />
                  <Fact label="Add-to-cart status" value={text(product.addToCartStatus, "not_added")} />
                </div>
                <p className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-400">{text(product.whySelected, "Selected from database-backed recommendation result.")}</p>
                <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-2 text-xs leading-5 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">{text(product.safetyNote, "Patch test first and introduce one new product at a time.")}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-200 p-4 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
            No safety-appropriate database product was available. The system intentionally avoided targeted or active products.
          </p>
        )}
      </Section>

      <Section title="Suggested Supportive Routine">
        <div className="grid gap-3 sm:grid-cols-2">
          <ListBlock title="Morning" values={routine?.morning} />
          <ListBlock title="Evening" values={routine?.evening} />
          <ListBlock title="Use with caution" values={routine?.useWithCaution} />
          <ListBlock title="Next steps" values={routine?.suggestedNextSteps} />
        </div>
      </Section>

      <Section title="Ingredient Evidence Summary">
        {viewMode === "patient" ? (
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-900/30 text-xs text-slate-500 leading-relaxed italic">
            Evidence notes are available for selected product ingredients. This is general skincare information, not medical advice.
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400 leading-relaxed">
              {text(
                record(report.evidenceSummary)?.overallSummary,
                "Evidence notes are available for selected product ingredients."
              )}
            </p>
            {listRecords(record(report.evidenceSummary)?.productEvidence).map((pe, idx) => (
              <div
                key={String(pe.productId || idx)}
                className="rounded-2xl border border-slate-200/60 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-900/30 text-xs space-y-1.5"
              >
                <div className="font-bold text-slate-800 dark:text-slate-200">{String(pe.productName)}</div>
                <div className="grid gap-2 sm:grid-cols-2 mt-2">
                  <Fact label="Matched ingredients" value={joinList(pe.matchedIngredients)} />
                  <Fact label="Missing evidence ingredients" value={joinList(pe.missingEvidenceIngredients)} />
                  <Fact label="Caution ingredients" value={joinList(pe.cautionIngredients)} />
                  <Fact label="Source types" value={joinList(pe.sourceTypes)} />
                  <Fact label="Evidence strengths" value={joinList(pe.evidenceStrengths)} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>


      {!compact ? (
        <Section title="Explainability and Uncertainty">
          <div className="grid gap-3 sm:grid-cols-3">
            <ListBlock title="Signals used" values={explainability?.explanation} />
            <ListBlock title="Uncertainty notes" values={explainability?.uncertaintyNotes} />
            <ListBlock title="Model limitations" values={explainability?.modelLimitations} />
          </div>
        </Section>
      ) : null}

      <Section title="Privacy and Data Handling">
        <div className="flex gap-3 rounded-2xl border border-teal-200 bg-teal-50 p-4 text-sm leading-6 text-teal-950 dark:border-teal-900/50 dark:bg-teal-950/30 dark:text-teal-100">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p>The uploaded image was used only for this analysis session. The system stores privacy-safe metadata and report summaries only.</p>
            <p className="mt-1">Raw image binary, base64 image data, object URLs, face crops, local file paths, full hidden prompts, and API keys are not stored.</p>
            <p className="mt-1 text-xs">Stored fields: {joinList(privacy?.storedFields)}</p>
          </div>
        </div>
      </Section>

      <Section title="Non-Diagnostic Disclaimer">
        <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
          <FileText className="mt-0.5 h-5 w-5 shrink-0" />
          {text(report.disclaimer, "This report provides non-diagnostic skincare guidance generated by an AI system and does not replace a dermatologist or licensed clinician.")}
        </div>
      </Section>
    </article>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-3xl border border-slate-200/70 bg-white/82 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950/70">
      <h2 className="text-base font-semibold text-slate-950 dark:text-slate-100">{title}</h2>
      {children}
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-3 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 break-words text-sm font-medium text-slate-950 dark:text-slate-100">{value}</div>
    </div>
  );
}

function ReportRow({
  label,
  value,
  confidence,
  note,
  viewMode = "patient",
}: {
  label: string;
  value: string;
  confidence: string;
  note: string;
  viewMode?: "patient" | "expert";
}) {
  return (
    <div className={`grid border-t border-slate-200/70 text-xs dark:border-slate-800 ${viewMode === "expert" ? "grid-cols-4" : "grid-cols-3"}`}>
      <Cell>{label}</Cell>
      <Cell>{value}</Cell>
      {viewMode === "expert" && <Cell>{confidence}</Cell>}
      <Cell>{note}</Cell>
    </div>
  );
}

function Cell({ children }: { children: ReactNode }) {
  return <div className="min-w-0 break-words p-3">{children}</div>;
}

function ListBlock({ title, values }: { title: string; values: unknown }) {
  const items = Array.isArray(values) ? values.map(String).filter(Boolean) : [];
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-3 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{title}</div>
      {items.length ? (
        <ul className="mt-2 space-y-1 text-sm leading-6">
          {items.map((item) => (
            <li key={item}>- {item}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Not specified.</p>
      )}
    </div>
  );
}

function record(value: unknown): ReportRecord | undefined {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as ReportRecord) : undefined;
}

function listRecords(value: unknown): ReportRecord[] {
  return Array.isArray(value) ? value.filter((item): item is ReportRecord => Boolean(record(item))) : [];
}

function text(value: unknown, fallback: string) {
  if (typeof value === "string" && value.trim()) return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return fallback;
}

function formatDate(value: unknown) {
  if (!value) return "not available";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

function formatFileSize(value: unknown) {
  if (typeof value !== "number") return "not provided";
  if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(1)} MB`;
  if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${value} B`;
}

function percent(value: unknown) {
  if (typeof value !== "number") return "not available";
  const pct = value <= 1 ? value * 100 : value;
  return `${Math.round(pct)}%`;
}

function yesNo(value: unknown) {
  return value === true ? "Yes" : value === false ? "No" : "unknown";
}

function joinList(value: unknown) {
  if (!Array.isArray(value) || !value.length) return "none";
  return value.map(String).join(", ");
}

function triageText(level: string) {
  if (level === "HIGH_RISK") {
    return "Consider consulting a dermatologist or doctor before starting targeted active products. The product suggestions below are limited to gentle supportive skincare.";
  }
  if (level === "UNCERTAIN") {
    return "The visual result is uncertain, so the routine is kept conservative. Retaking the image in better lighting may improve reliability.";
  }
  if (level === "MODERATE_RISK") {
    return "The image-based analysis suggests a mild/moderate acne-support routine. Product suggestions remain conservative and non-diagnostic.";
  }
  return "The image analysis suggests a stable non-diagnostic skincare support path.";
}

function routineRole(product: ReportRecord) {
  const textValue = `${text(product.category, "")} ${text(product.name, "")}`.toLowerCase();
  if (textValue.includes("cleanser") || textValue.includes("face_wash")) return "cleanser";
  if (textValue.includes("moisturizer") || textValue.includes("barrier") || textValue.includes("lotion")) return "moisturizer";
  if (textValue.includes("sunscreen")) return "sunscreen";
  return "optional concern support";
}
