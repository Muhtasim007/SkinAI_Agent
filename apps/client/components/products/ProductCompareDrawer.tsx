"use client";

import * as React from "react";
import { ArrowRightLeft, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { compareProducts, type ApiRecord } from "@/lib/backend";
import { ProductCompareTable } from "./ProductCompareTable";
import { toast } from "sonner";

export function ProductCompareDrawer({
  comparedProductIds,
  onRemove,
  onClear,
  userContext,
}: {
  comparedProductIds: string[];
  onRemove: (id: string) => void;
  onClear: () => void;
  userContext?: {
    skinType?: string;
    condition?: string;
    safetyTriage?: string;
    userPreferences?: any;
  };
}) {
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [comparisonData, setComparisonData] = React.useState<{
    products: ApiRecord[];
    comparison: ApiRecord;
  } | null>(null);

  const fetchComparison = async () => {
    if (comparedProductIds.length < 2) {
      toast.error("Select at least 2 products to compare.");
      return;
    }
    setLoading(true);
    try {
      const res = await compareProducts(comparedProductIds, userContext);
      if (res.ok) {
        setComparisonData({
          products: res.products,
          comparison: res.comparison,
        });
        setOpen(true);
      }
    } catch (err) {
      toast.error("Failed to compare products.");
    } finally {
      setLoading(false);
    }
  };

  if (comparedProductIds.length === 0) return null;

  return (
    <>
      {/* Floating comparison bar */}
      <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 flex items-center gap-4 rounded-full border border-slate-200 bg-white/95 px-6 py-3 shadow-2xl backdrop-blur dark:border-slate-800 dark:bg-slate-950/95 max-w-[90vw] md:max-w-xl transition-all duration-300">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
          <ArrowRightLeft className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          <span>{comparedProductIds.length} products selected</span>
        </div>

        <div className="flex gap-2">
          <Button
            size="sm"
            onClick={fetchComparison}
            disabled={comparedProductIds.length < 2 || loading}
            className="bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950 rounded-full text-xs"
          >
            {loading ? "Comparing..." : "Compare Now"}
          </Button>
          <Button variant="outline" size="sm" onClick={onClear} className="rounded-full text-xs">
            Clear
          </Button>
        </div>
      </div>

      {/* Comparison Modal Overlay */}
      {open && comparisonData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm dark:bg-slate-950/80">
          <div className="flex flex-col rounded-3xl border border-slate-200 bg-white/95 shadow-2xl dark:border-slate-800 dark:bg-slate-900/95 max-w-4xl w-full max-h-[85vh] overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 p-5">
              <div>
                <h2 className="text-base font-bold flex items-center gap-2">
                  <ArrowRightLeft className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  Product Comparison 2.0
                </h2>
                <p className="text-[10px] text-slate-400">
                  {comparisonData.comparison.summary as string}
                </p>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setOpen(false)} className="rounded-full">
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-5">
              <ProductCompareTable
                products={comparisonData.products}
                comparison={comparisonData.comparison}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
