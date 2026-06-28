"use client";

import { ProductEvidence, ProductEvidenceCard } from "./ProductEvidenceCard";

export function RecommendationGroundingCard({
  grounding,
  evidence,
}: {
  grounding: Record<string, unknown> | null;
  evidence: ProductEvidence[];
}) {
  return (
    <section className="space-y-3 rounded-2xl border border-slate-200/70 bg-white/82 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/72">
      <div>
        <h2 className="text-sm font-semibold">Recommendation Grounding</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">Database validation, LLM use, safety guard, and ranking profile</p>
      </div>
      {grounding ? (
        <dl className="grid gap-2 text-xs text-slate-600 dark:text-slate-400 sm:grid-cols-2">
          <Field label="Mode" value={String(grounding.mode ?? "unknown")} />
          <Field label="Product source" value={String(grounding.productSource ?? "unknown")} />
          <Field label="LLM attempted" value={formatBool(grounding.llmAttempted)} />
          <Field label="LLM used" value={formatBool(grounding.llmUsed)} />
          <Field label="LLM failure reason" value={String(grounding.llmFailureReason ?? "none")} />
          <Field label="Database used" value={formatBool(grounding.databaseUsed)} />
          <Field label="Safety pre-filter" value={formatBool(grounding.safetyPreFilterApplied)} />
          <Field label="Candidate count" value={String(grounding.candidateProductCount ?? 0)} />
          <Field label="Hallucination guard" value={String(grounding.hallucinationGuard ?? "unknown")} />
          <Field label="Safety recommendation guard" value={String(grounding.safetyRecommendationGuard ?? "unknown")} />
          <Field label="Safety reason" value={String(grounding.safetyRecommendationGuardReason ?? "none")} />
          <Field label="Fallback reason" value={String(grounding.fallbackReason ?? "none")} />
          <Field label="Personalization used" value={formatBool(grounding.personalizationUsed)} />
          <Field label="Preference matched" value={formatList(grounding.personalizationExplanation)} />
          <div className="sm:col-span-2">
            <Field label="Recommendation profile" value={profileExplanation(grounding.recommendationProfile)} />
          </div>
          <details className="mt-1 rounded-xl border border-slate-200/70 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/60 sm:col-span-2">
            <summary className="cursor-pointer font-medium">Developer details</summary>
            <div className="mt-2 grid gap-1 break-words">
              <div>Before safety: {formatList(grounding.candidateProductIdsBeforeSafety)}</div>
              <div>After safety: {formatList(grounding.candidateProductIdsAfterSafety)}</div>
              <div>Excluded unsafe IDs: {formatList(grounding.excludedUnsafeProductIds)}</div>
              <div>Excluded unsafe slugs: {formatList(grounding.excludedUnsafeProductSlugs)}</div>
              <div>Recommendation profile: {JSON.stringify(grounding.recommendationProfile ?? {})}</div>
              <div>Ranking metadata: {JSON.stringify(grounding.rankingMetadata ?? {})}</div>
              <div>Preference snapshot: {JSON.stringify(grounding.preferenceSnapshot ?? {})}</div>
            </div>
          </details>
        </dl>
      ) : (
        <p className="text-xs text-slate-500 dark:text-slate-400">No grounding record loaded yet.</p>
      )}
      <div className="space-y-2">
        {evidence.map((item) => (
          <ProductEvidenceCard key={item.productId} evidence={item} />
        ))}
      </div>
    </section>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-white/65 p-2.5 dark:border-slate-800 dark:bg-slate-900/40">
      <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="mt-1 break-words font-medium text-slate-900 dark:text-slate-100">{value}</dd>
    </div>
  );
}

function formatList(value: unknown) {
  return Array.isArray(value) && value.length ? value.map(String).join(", ") : "none";
}

function formatBool(value: unknown) {
  return value === true ? "Yes" : value === false ? "No" : "unknown";
}

function profileExplanation(value: unknown) {
  if (!value || typeof value !== "object") return "unknown";
  const profile = value as Record<string, unknown>;
  return String(profile.explanation ?? "unknown");
}
