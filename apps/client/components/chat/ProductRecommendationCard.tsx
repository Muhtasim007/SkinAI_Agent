"use client";

import { CheckCircle2, FlaskConical, ShoppingCart, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ProductEvidence } from "./ProductEvidenceCard";
import { ProductCompareButton } from "../products/ProductCompareButton";
import { ProductIngredientChips } from "../products/ProductIngredientChips";
import { ProductSafetyBadge } from "../products/ProductSafetyBadges";

export function ProductRecommendationCard({
  evidence,
  adding,
  added,
  onAddToCart,
  onCompare,
  onReviewSummary,
  onViewEvidence,
  viewMode = "patient",
  comparedProductIds,
}: {
  evidence: ProductEvidence;
  adding: boolean;
  added?: boolean;
  onAddToCart: (evidence: ProductEvidence) => void;
  onCompare: (evidence: ProductEvidence) => void;
  onReviewSummary: (evidence: ProductEvidence) => void;
  onViewEvidence?: (evidence: ProductEvidence) => void;
  viewMode?: "patient" | "expert";
  comparedProductIds?: string[];
}) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200/70 bg-white/88 p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-teal-950/10 dark:border-slate-800 dark:bg-slate-950/78">
      <div className="flex-1 space-y-2.5">
        {/* Product name + price */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-slate-950 dark:text-slate-100">{evidence.productName}</h3>
            {viewMode === "expert" && (
              <p className="break-all text-xs text-slate-400 dark:text-slate-500">{evidence.productSlug ?? evidence.productId}</p>
            )}
          </div>
          <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold dark:bg-slate-900">
            ${evidence.price}
          </span>
        </div>

        {/* Category + routine role + safety badge */}
        <div className="flex flex-wrap gap-1 text-xs">
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700 dark:bg-slate-900 dark:text-slate-300">
            {evidence.category ?? "database product"}
          </span>
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
            {evidence.coreRoutineRole ?? "optional"}
          </span>
          {/* Safety profile badge — visible in both modes but more prominent in expert */}
          {evidence.safetyProfile && (
            <ProductSafetyBadge safetyProfile={evidence.safetyProfile} />
          )}
        </div>

        {/* Ingredient chips — patient sees ≤4, expert sees all */}
        {evidence.ingredients && evidence.ingredients.length > 0 && (
          <ProductIngredientChips
            ingredients={evidence.ingredients}
            maxVisible={viewMode === "expert" ? 99 : 4}
            showLabels={false}
          />
        )}

        {/* Expert-only: skin type / concern match */}
        {viewMode === "expert" && (
          <div className="grid gap-1 text-xs text-slate-500 dark:text-slate-400">
            <div>Skin type match: {evidence.skinTypeMatch ?? "general"}</div>
            <div>Concern match: {evidence.conditionConcernMatch ?? "general support"}</div>
          </div>
        )}

        {/* Why selected — plain language */}
        <p className="text-xs leading-5 text-slate-700 dark:text-slate-300">{evidence.reasonSelected}</p>

        {/* Safety caution note */}
        {evidence.safetyCaution && (
          <p className="rounded-xl border border-amber-200/70 bg-amber-50 p-2 text-xs leading-5 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            {evidence.safetyCaution}
          </p>
        )}

        {/* Expert: database validation status */}
        {viewMode === "expert" && evidence.databaseValidationStatus && (
          <div className="flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            {evidence.databaseValidationStatus}
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          onClick={() => onAddToCart(evidence)}
          disabled={adding || added}
          className="min-w-28 flex-1 bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-300"
        >
          {added ? <CheckCircle2 className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
          {added ? "Added" : adding ? "Adding…" : "Add to Cart"}
        </Button>
        {onViewEvidence ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onViewEvidence(evidence)}
            className="min-w-32 flex-1 border-teal-200 text-teal-700 hover:bg-teal-50 dark:border-teal-800 dark:text-teal-300 dark:hover:bg-teal-950/40"
          >
            <FlaskConical className="h-4 w-4" />
            View Evidence
          </Button>
        ) : null}
        {viewMode === "expert" ? (
          <ProductCompareButton
            productId={evidence.productId}
            comparedProductIds={comparedProductIds ?? []}
            onToggle={() => onCompare(evidence)}
          />
        ) : null}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onReviewSummary(evidence)}
          className="min-w-28 flex-1"
        >
          <Star className="h-4 w-4" />
          Reviews
        </Button>
      </div>
    </article>
  );
}
