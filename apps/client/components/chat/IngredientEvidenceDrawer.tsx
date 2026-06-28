"use client";

import * as React from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FlaskConical,
  Info,
  Shield,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getProductEvidence, type IngredientEvidenceRecord, type ProductEvidenceResult } from "@/lib/backend";
import { cn } from "@/lib/utils";
import { FeedbackWidget } from "../feedback/FeedbackWidget";

// ─── Evidence Strength Badge ─────────────────────────────────────────────────

function EvidenceStrengthBadge({ strength }: { strength: string }) {
  const map: Record<string, { label: string; className: string }> = {
    general: {
      label: "General",
      className:
        "border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300",
    },
    moderate: {
      label: "Moderate",
      className:
        "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-300",
    },
    limited: {
      label: "Limited",
      className:
        "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200",
    },
  };
  const { label, className } = map[strength] ?? map.general;
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide",
        className,
      )}
    >
      {label} evidence
    </span>
  );
}

// ─── Triage Compatibility Badge ───────────────────────────────────────────────

function TriageCompatBadge({ compatible }: { compatible: boolean }) {
  return compatible ? (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
      <CheckCircle2 className="h-3 w-3" />
      Compatible
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
      <AlertTriangle className="h-3 w-3" />
      Caution
    </span>
  );
}

// ─── Source Type Badge ────────────────────────────────────────────────────────

function SourceTypeBadge({ sourceType }: { sourceType: string }) {
  const labels: Record<string, string> = {
    curated_internal: "Curated Internal",
    guideline: "Guideline",
    pubmed: "PubMed",
    textbook: "Textbook",
    label: "Product Label",
  };
  return (
    <span className="inline-flex rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
      {labels[sourceType] ?? sourceType}
    </span>
  );
}

// ─── Single Evidence Card ─────────────────────────────────────────────────────

function EvidenceCard({
  record,
  viewMode,
}: {
  record: IngredientEvidenceRecord;
  viewMode: "patient" | "expert";
}) {
  const [sourcesOpen, setSourcesOpen] = React.useState(false);

  return (
    <div
      className={cn(
        "rounded-2xl border p-3 text-xs transition",
        record.triageCompatible
          ? "border-slate-200/70 bg-white/80 dark:border-slate-800 dark:bg-slate-950/60"
          : "border-red-200/70 bg-red-50/60 dark:border-red-900/50 dark:bg-red-950/20",
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="font-semibold text-slate-900 dark:text-slate-100">
            {record.displayName}
          </div>
          {viewMode === "expert" && (
            <div className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
              {record.ingredientKey}
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-1">
          <TriageCompatBadge compatible={record.triageCompatible} />
          <EvidenceStrengthBadge strength={record.evidenceStrength} />
        </div>
      </div>

      {/* Summary */}
      <p className="mt-2 leading-5 text-slate-700 dark:text-slate-300">{record.summary}</p>

      {/* Safety note */}
      {record.safetyNote ? (
        <div
          className={cn(
            "mt-2 flex gap-2 rounded-xl border p-2 text-[11px] leading-5",
            record.triageCompatible
              ? "border-amber-200/70 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
              : "border-red-200/70 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200",
          )}
        >
          {record.triageCompatible ? (
            <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          ) : (
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          )}
          {record.safetyNote}
        </div>
      ) : null}

      {!record.triageCompatible ? (
        <div className="mt-2 rounded-xl border border-red-200/70 bg-red-50 p-2 text-[11px] leading-5 text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
          This ingredient is not recommended for this triage profile in the prototype safety policy.
        </div>
      ) : null}

      {/* Expert details + sources */}
      {viewMode === "expert" ? (
        <div className="mt-2 space-y-1">
          {record.concerns.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {record.concerns.map((c) => (
                <span
                  key={c}
                  className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] text-teal-700 dark:bg-teal-950/40 dark:text-teal-300"
                >
                  {c.replace(/_/g, " ")}
                </span>
              ))}
            </div>
          ) : null}
          <div className="flex flex-wrap items-center gap-1">
            <SourceTypeBadge sourceType={record.sourceType} />
            {record.sourceUrl ? (
              <a
                href={record.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-[10px] text-blue-600 underline underline-offset-2 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200"
              >
                Source <ExternalLink className="h-2.5 w-2.5" />
              </a>
            ) : null}
          </div>
        </div>
      ) : (
        /* Patient mode: sources behind accordion */
        <button
          type="button"
          onClick={() => setSourcesOpen((prev) => !prev)}
          className="mt-2 flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
        >
          {sourcesOpen ? (
            <ChevronDown className="h-3 w-3" />
          ) : (
            <ChevronRight className="h-3 w-3" />
          )}
          Sources
        </button>
      )}

      {/* Source meta (patient: hidden by default) */}
      {(viewMode === "expert" || sourcesOpen) && (
        <div className="mt-1 space-y-1 text-[10px] text-slate-500 dark:text-slate-400">
          <p>{record.sourceTitle}</p>
          {record.citationText ? <p>{record.citationText}</p> : null}
        </div>
      )}

      {/* Per-record disclaimer */}
      <p className="mt-2 text-[10px] italic leading-4 text-slate-400 dark:text-slate-500">
        {record.nonDiagnosticDisclaimer}
      </p>
    </div>
  );
}

// ─── Skeleton Loader ─────────────────────────────────────────────────────────

function EvidenceSkeleton() {
  return (
    <div className="space-y-3">
      {[...Array(3)].map((_, i) => (
        <div
          key={i}
          className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-slate-100/80 dark:border-slate-800 dark:bg-slate-900/60"
        />
      ))}
    </div>
  );
}

// ─── Main Drawer ──────────────────────────────────────────────────────────────

export function IngredientEvidenceDrawer({
  productId,
  productName,
  safetyTriage,
  skinType,
  concerns,
  viewMode = "patient",
  onClose,
}: {
  productId: string;
  productName?: string;
  safetyTriage?: string;
  skinType?: string;
  concerns?: string[];
  viewMode?: "patient" | "expert";
  onClose: () => void;
}) {
  const [requestState, setRequestState] = React.useState<{
    productId: string;
    data: ProductEvidenceResult | null;
    error: string | null;
  } | null>(null);
  const concernsKey = React.useMemo(() => concerns?.join(",") ?? "", [concerns]);

  React.useEffect(() => {
    let active = true;
    const concernList = concernsKey ? concernsKey.split(",").filter(Boolean) : undefined;

    getProductEvidence(productId, { safetyTriage, skinType, concerns: concernList })
      .then((res) => {
        if (active) setRequestState({ productId, data: res.evidence, error: null });
      })
      .catch((err: unknown) =>
        active
          ? setRequestState({
              productId,
              data: null,
              error: err instanceof Error ? err.message : "Failed to load evidence",
            })
          : undefined,
      );

    return () => {
      active = false;
    };
  }, [productId, safetyTriage, skinType, concernsKey]);

  // Close on Escape key
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const loading = requestState?.productId !== productId;
  const error = loading ? null : requestState?.error ?? null;
  const data = loading ? null : requestState?.data ?? null;
  const isHighRisk = safetyTriage === "HIGH_RISK" || safetyTriage === "UNCERTAIN";
  const incompatibleCount = data?.matchedEvidence.filter((e) => !e.triageCompatible).length ?? 0;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel — slide in from right on desktop, bottom sheet on mobile */}
      <aside
        className="fixed bottom-0 right-0 z-50 flex h-[92dvh] w-full flex-col rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950 sm:bottom-auto sm:top-0 sm:h-full sm:w-[460px] sm:rounded-none sm:rounded-l-3xl"
        role="dialog"
        aria-label={`Ingredient evidence for ${productName ?? "product"}`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 p-4 dark:border-slate-800">
          <div className="flex gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">Product Evidence</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {productName ?? "Loading…"}
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close evidence drawer"
            className="shrink-0"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Body — scrollable */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Non-diagnostic notice */}
          <div className="mb-4 flex gap-2 rounded-2xl border border-teal-200 bg-teal-50 p-3 text-xs leading-5 text-teal-800 dark:border-teal-900/50 dark:bg-teal-950/30 dark:text-teal-200">
            <BookOpen className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Evidence-informed skincare support.</strong> Curated ingredient notes for
              informational purposes only. This does not replace professional care.
            </span>
          </div>

          {/* Loading */}
          {loading && <EvidenceSkeleton />}

          {/* Error */}
          {error && !loading ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
              <p className="font-semibold">Could not load evidence</p>
              <p className="mt-1 opacity-80">{error}</p>
            </div>
          ) : null}

          {data && !loading ? (
            <div className="space-y-5">
              {/* Product info */}
              <section className="space-y-2 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  {data.product.name}
                </div>
                <div className="flex flex-wrap gap-1">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {(data.product.category ?? data.product.productCategory).replace(/_/g, " ")}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {data.product.safetyProfile.replace(/_/g, " ")}
                  </span>
                  {data.product.routineRole ? (
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                      {data.product.routineRole}
                    </span>
                  ) : null}
                </div>
                {data.product.whySelected ? (
                  <p className="leading-5 text-slate-600 dark:text-slate-400">
                    {data.product.whySelected}
                  </p>
                ) : null}
                {data.product.ingredients.length > 0 ? (
                  <div>
                    <div className="mb-1 font-medium text-slate-500 dark:text-slate-400">
                      Key ingredients
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {data.product.ingredients.slice(0, 12).map((ing) => (
                        <span
                          key={ing}
                          className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] dark:border-slate-700 dark:bg-slate-950"
                        >
                          {ing}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </section>

              {/* Safety summary */}
              <section>
                <div
                  className={cn(
                    "flex gap-2 rounded-2xl border p-3 text-xs leading-5",
                    isHighRisk && incompatibleCount > 0
                      ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
                      : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200",
                  )}
                >
                  {isHighRisk && incompatibleCount > 0 ? (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                  ) : (
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                  )}
                  {data.safetySummary}
                </div>
              </section>

              {/* Evidence notes */}
              <section className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Evidence notes ({data.matchedEvidence.length})
                </h3>
                {data.matchedEvidence.length === 0 ? (
                  <div className="flex gap-2 rounded-2xl border border-dashed border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    <Info className="mt-0.5 h-4 w-4 shrink-0" />
                    No curated evidence records found for this product ingredients list. This does not
                    mean the product is unsafe — it means no internal evidence record exists yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {data.matchedEvidence.map((record, i) => (
                      <EvidenceCard
                        key={`${record.ingredientKey}-${record.evidenceType}-${i}`}
                        record={record}
                        viewMode={viewMode}
                      />
                    ))}
                  </div>
                )}
              </section>

              {/* Missing evidence */}
              {data.missingEvidenceIngredients.length > 0 ? (
                <section className="space-y-1 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                  <div className="font-medium text-slate-700 dark:text-slate-300">
                    Ingredients without curated evidence
                  </div>
                  <p className="text-slate-500 dark:text-slate-400">
                    The following ingredients are listed on this product but have no curated
                    evidence record in the database yet:
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {data.missingEvidenceIngredients.map((ing) => (
                      <span
                        key={ing}
                        className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400"
                      >
                        {ing}
                      </span>
                    ))}
                  </div>
                </section>
              ) : null}

              {/* Global disclaimer */}
              <section className="rounded-2xl border border-amber-200/70 bg-amber-50 p-3 text-[11px] leading-5 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                {data.disclaimer}
              </section>

              {/* Feedback Loop */}
              <FeedbackWidget
                targetType="evidence"
                targetId={productId}
                productId={productId}
              />
            </div>
          ) : null}
        </div>
      </aside>
    </>
  );
}
