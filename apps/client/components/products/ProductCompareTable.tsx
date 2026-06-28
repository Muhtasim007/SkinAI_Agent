"use client";

import * as React from "react";
import { CheckCircle2, AlertTriangle, ShieldCheck, HelpCircle } from "lucide-react";
import type { ApiRecord } from "@/lib/backend";

export function ProductCompareTable({
  products,
  comparison,
}: {
  products: ApiRecord[];
  comparison: ApiRecord;
}) {
  const [localViewMode, setLocalViewMode] = React.useState<"patient" | "expert">("patient");

  const getHighlightColor = (productId: string) => {
    if (productId === comparison.bestForSensitiveSkin) return "border-teal-500 bg-teal-50/20 dark:border-teal-400 dark:bg-teal-950/20";
    if (productId === comparison.bestForBudget) return "border-indigo-500 bg-indigo-50/20 dark:border-indigo-400 dark:bg-indigo-950/20";
    return "";
  };

  return (
    <div className="space-y-4">
      {/* View Mode Toggle */}
      <div className="flex justify-end gap-1.5">
        <button
          onClick={() => setLocalViewMode("patient")}
          className={`rounded-full px-3 py-1 text-[10px] font-bold transition ${
            localViewMode === "patient"
              ? "bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950"
              : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
          }`}
        >
          Patient View
        </button>
        <button
          onClick={() => setLocalViewMode("expert")}
          className={`rounded-full px-3 py-1 text-[10px] font-bold transition ${
            localViewMode === "expert"
              ? "bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950"
              : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
          }`}
        >
          Expert View
        </button>
      </div>

      {/* Comparison Grid */}
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${products.length + 1}, minmax(0, 1fr))` }}>
        {/* Row 1: Headers */}
        <div className="flex items-center text-xs font-bold text-slate-400 dark:text-slate-500 p-2">
          Feature
        </div>
        {products.map((product) => (
          <div
            key={String(product.id)}
            className={`rounded-2xl border border-slate-200/60 p-4 dark:border-slate-800 flex flex-col justify-between ${getHighlightColor(
              String(product.id)
            )}`}
          >
            <div>
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">{String(product.name)}</div>
              <div className="text-[10px] text-slate-400 capitalize mt-0.5">{String(product.category)}</div>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs font-bold text-teal-600 dark:text-teal-400">
              <span>${Number(product.price).toFixed(2)}</span>
              {product.id === comparison.safestForCurrentTriage && (
                <span className="flex items-center gap-0.5 text-[9px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded-full dark:bg-emerald-950 dark:text-emerald-300">
                  <ShieldCheck className="h-3 w-3" />
                  Safest Choice
                </span>
              )}
            </div>
          </div>
        ))}

        {localViewMode === "patient" ? (
          <>
            {/* Patient Row 2: Pros */}
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 p-2 border-t border-slate-100 dark:border-slate-800 flex items-center">
              Benefits / Pros
            </div>
            {products.map((product) => (
              <div key={String(product.id)} className="p-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                {(product.pros as string[] || []).map((pro, index) => (
                  <div key={index} className="flex items-start gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
                    <span>{pro}</span>
                  </div>
                ))}
              </div>
            ))}

            {/* Patient Row 3: Cautions */}
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 p-2 border-t border-slate-100 dark:border-slate-800 flex items-center">
              Cautions
            </div>
            {products.map((product) => (
              <div key={String(product.id)} className="p-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                {(product.cautions as string[] || []).map((caution, index) => (
                  <div key={index} className="flex items-start gap-1">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>{caution}</span>
                  </div>
                ))}
              </div>
            ))}
          </>
        ) : (
          <>
            {/* Expert Row 2: Safety Profile */}
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 p-2 border-t border-slate-100 dark:border-slate-800 flex items-center">
              Safety Profile
            </div>
            {products.map((product) => (
              <div key={String(product.id)} className="p-2 border-t border-slate-100 dark:border-slate-800 text-xs font-mono capitalize">
                {String(product.safetyProfile || "basic_support").replace(/_/g, " ")}
              </div>
            ))}

            {/* Expert Row 3: Evidence Coverage */}
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 p-2 border-t border-slate-100 dark:border-slate-800 flex items-center">
              Evidence Coverage
            </div>
            {products.map((product) => {
              const ev = product.evidenceCoverage as ApiRecord;
              return (
                <div key={String(product.id)} className="p-2 border-t border-slate-100 dark:border-slate-800 text-xs space-y-1">
                  <div className="font-bold text-teal-600 dark:text-teal-400">
                    {Number(ev?.evidenceCount ?? 0)} Curated Records
                  </div>
                  {((ev?.matchedIngredients as string[]) || []).length > 0 && (
                    <div className="text-[10px] text-slate-500">
                      Matches: {((ev?.matchedIngredients as string[]) || []).join(", ")}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Expert Row 4: Triage Compatibility */}
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 p-2 border-t border-slate-100 dark:border-slate-800 flex items-center">
              Triage Compatibility
            </div>
            {products.map((product) => (
              <div key={String(product.id)} className="p-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                {product.triageCompatibility ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Compatible
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-red-600 dark:text-red-400">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Caution Flagged
                  </span>
                )}
              </div>
            ))}

            {/* Expert Row 5: Skin Types & Concerns */}
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 p-2 border-t border-slate-100 dark:border-slate-800 flex items-center">
              Database Matches
            </div>
            {products.map((product) => (
              <div key={String(product.id)} className="p-2 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-500 space-y-1">
                <div>Types: {((product.skinTypes as string[]) || []).join(", ") || "all"}</div>
                <div>Concerns: {((product.concerns as string[]) || []).join(", ") || "general"}</div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
