"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ProductEvidence } from "./ProductEvidenceCard";
import { ProductRecommendationCard } from "./ProductRecommendationCard";
import { IngredientEvidenceDrawer } from "./IngredientEvidenceDrawer";
import { ConsultationFirstBadge, UncertainResultBadge } from "../products/ProductSafetyBadges";

export function ProductRecommendationGrid({
  evidence,
  addingProductId,
  addedProductIds,
  onAddToCart,
  onCompare,
  onReviewSummary,
  highRisk,
  viewMode = "patient",
  safetyTriage,
  skinType,
  concerns,
  comparedProductIds,
}: {
  evidence: ProductEvidence[];
  addingProductId?: string | null;
  addedProductIds?: Set<string>;
  onAddToCart: (evidence: ProductEvidence) => void;
  onCompare: (evidence: ProductEvidence) => void;
  onReviewSummary: (evidence: ProductEvidence) => void;
  highRisk?: boolean;
  viewMode?: "patient" | "expert";
  /** Current safety triage level — forwarded to evidence drawer for compatibility checks */
  safetyTriage?: string;
  skinType?: string;
  concerns?: string[];
  comparedProductIds?: string[];
}) {
  const [evidenceProductId, setEvidenceProductId] = React.useState<string | null>(null);
  const [evidenceProductName, setEvidenceProductName] = React.useState<string | undefined>();
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const handleViewEvidence = React.useCallback((ev: ProductEvidence) => {
    setEvidenceProductId(ev.productId);
    setEvidenceProductName(ev.productName);
  }, []);

  const handleCloseEvidence = React.useCallback(() => {
    setEvidenceProductId(null);
    setEvidenceProductName(undefined);
  }, []);

  const scrollBy = (dir: "left" | "right") => {
    if (!scrollRef.current) return;
    const amount = scrollRef.current.clientWidth * 0.85;
    scrollRef.current.scrollBy({ left: dir === "right" ? amount : -amount, behavior: "smooth" });
  };

  if (!evidence.length) return null;

  const uncertain = safetyTriage === "UNCERTAIN";

  return (
    <>
      <section className="rounded-2xl border border-slate-200/70 bg-white/75 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/60">
        {/* Header */}
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Recommended Products</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Evidence-informed skincare support — safety-aware selection from synthetic catalog
            </p>
          </div>
          {/* Arrow controls — desktop only */}
          {evidence.length > 2 && (
            <div className="hidden md:flex items-center gap-1">
              <button
                type="button"
                onClick={() => scrollBy("left")}
                aria-label="Scroll products left"
                className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 transition"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollBy("right")}
                aria-label="Scroll products right"
                className="grid h-7 w-7 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 transition"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Safety notices */}
        <div className="mb-3 flex flex-wrap gap-2">
          {highRisk && (
            <>
              <ConsultationFirstBadge />
              <p className="w-full rounded-xl border border-rose-200 bg-rose-50 p-2 text-xs leading-5 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
                Consultation-first guidance: product suggestions are limited to gentle supportive skincare only.
              </p>
            </>
          )}
          {uncertain && (
            <>
              <UncertainResultBadge />
              <p className="w-full rounded-xl border border-amber-200 bg-amber-50 p-2 text-xs leading-5 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                Result uncertainty detected. Product suggestions are kept conservative. Retaking the image in better lighting may improve reliability.
              </p>
            </>
          )}
        </div>

        {/* Product grid — desktop 2-col grid, mobile horizontal scroll-snap */}
        <div
          ref={scrollRef}
          className={[
            // Mobile: horizontal scroll-snap
            "flex gap-3 overflow-x-auto scroll-smooth",
            "snap-x snap-mandatory",
            // Hide scrollbar on mobile but keep functionality
            "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            // Desktop: unwrap to a CSS grid
            "md:grid md:grid-cols-2 md:overflow-visible",
          ].join(" ")}
        >
          {evidence.map((item) => (
            <div
              key={item.productId}
              className="snap-start shrink-0 w-[85vw] sm:w-[70vw] md:w-auto md:shrink md:snap-none"
            >
              <ProductRecommendationCard
                evidence={item}
                adding={addingProductId === item.productId}
                added={addedProductIds?.has(item.productId) ?? false}
                onAddToCart={onAddToCart}
                onCompare={onCompare}
                onReviewSummary={onReviewSummary}
                onViewEvidence={handleViewEvidence}
                viewMode={viewMode}
                comparedProductIds={comparedProductIds}
              />
            </div>
          ))}
        </div>

        {/* Mobile swipe hint */}
        {evidence.length > 1 && (
          <p className="mt-2 text-center text-[10px] text-slate-400 dark:text-slate-500 md:hidden">
            Swipe to see more products.
          </p>
        )}
      </section>

      {/* Ingredient Evidence Drawer — mounted at grid level, no navigation */}
      {evidenceProductId ? (
        <IngredientEvidenceDrawer
          productId={evidenceProductId}
          productName={evidenceProductName}
          safetyTriage={safetyTriage}
          skinType={skinType}
          concerns={concerns}
          viewMode={viewMode}
          onClose={handleCloseEvidence}
        />
      ) : null}
    </>
  );
}
