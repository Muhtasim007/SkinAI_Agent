"use client";

import * as React from "react";
import type { ApiRecord } from "@/lib/backend";
import { Shield, Sparkles, AlertTriangle, ArrowRight, ArrowRightLeft } from "lucide-react";

interface ReportCompareTableProps {
  comparison: {
    left: ApiRecord;
    right: ApiRecord;
  };
}

export function ReportCompareTable({ comparison }: ReportCompareTableProps) {
  const { left, right } = comparison;

  // Helpers to get field value safely
  const getVal = (obj: ApiRecord, key: string, fallback = "N/A") => {
    return (obj[key] as string) || fallback;
  };

  const getNumVal = (obj: ApiRecord, key: string): number => {
    const val = obj[key];
    if (typeof val === "number") return val;
    if (typeof val === "string") {
      const parsed = parseFloat(val);
      return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
  };

  // YOLO count calculation
  const leftYolo = getNumVal(left, "yoloCount");
  const rightYolo = getNumVal(right, "yoloCount");
  const yoloDiff = rightYolo - leftYolo;

  const yoloText = () => {
    if (yoloDiff < 0) {
      return `${yoloDiff} (Improvement)`;
    }
    if (yoloDiff > 0) {
      return `+${yoloDiff} (Increase)`;
    }
    return "0 (No change)";
  };

  const yoloBadgeColor = () => {
    if (yoloDiff < 0) return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300";
    if (yoloDiff > 0) return "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300";
    return "bg-slate-100 text-slate-700 dark:bg-slate-900 dark:text-slate-300";
  };

  // Safety level colors
  const getSafetyColor = (level?: string) => {
    if (level === "HIGH_RISK") return "text-red-600 dark:text-red-400 font-bold";
    if (level === "MODERATE_RISK") return "text-amber-600 dark:text-amber-400 font-bold";
    if (level === "LOW_RISK") return "text-emerald-600 dark:text-emerald-400 font-bold";
    return "text-slate-500";
  };

  const leftProducts = (left.products as ApiRecord[]) || [];
  const rightProducts = (right.products as ApiRecord[]) || [];

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50">
            <th className="p-4 font-semibold text-slate-700 dark:text-slate-300 w-1/3">Feature</th>
            <th className="p-4 font-semibold text-slate-700 dark:text-slate-300 w-1/3 border-l border-slate-200 dark:border-slate-800">
              Report A (Before)
            </th>
            <th className="p-4 font-semibold text-slate-700 dark:text-slate-300 w-1/3 border-l border-slate-200 dark:border-slate-800">
              Report B (After)
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {/* Generated Date */}
          <tr>
            <td className="p-4 font-medium text-slate-900 dark:text-slate-100">Date Generated</td>
            <td className="p-4 text-slate-600 dark:text-slate-400 border-l border-slate-200 dark:border-slate-800">
              {left.generatedAt ? new Date(String(left.generatedAt)).toLocaleString() : "N/A"}
            </td>
            <td className="p-4 text-slate-600 dark:text-slate-400 border-l border-slate-200 dark:border-slate-800">
              {right.generatedAt ? new Date(String(right.generatedAt)).toLocaleString() : "N/A"}
            </td>
          </tr>

          {/* Skin Type */}
          <tr>
            <td className="p-4 font-medium text-slate-900 dark:text-slate-100">Estimated Skin Type</td>
            <td className="p-4 text-slate-600 dark:text-slate-400 border-l border-slate-200 dark:border-slate-800">
              {getVal(left, "skinType")}
            </td>
            <td className="p-4 text-slate-600 dark:text-slate-400 border-l border-slate-200 dark:border-slate-800">
              {getVal(right, "skinType")}
              {getVal(left, "skinType") !== getVal(right, "skinType") && getVal(left, "skinType") !== "N/A" && getVal(right, "skinType") !== "N/A" && (
                <span className="ml-2 inline-flex items-center rounded-full bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium text-teal-700 dark:bg-teal-950/40 dark:text-teal-300">
                  Changed
                </span>
              )}
            </td>
          </tr>

          {/* Skin Condition */}
          <tr>
            <td className="p-4 font-medium text-slate-900 dark:text-slate-100">Estimated Condition</td>
            <td className="p-4 text-slate-600 dark:text-slate-400 border-l border-slate-200 dark:border-slate-800">
              {getVal(left, "condition")}
            </td>
            <td className="p-4 text-slate-600 dark:text-slate-400 border-l border-slate-200 dark:border-slate-800">
              {getVal(right, "condition")}
              {getVal(left, "condition") !== getVal(right, "condition") && getVal(left, "condition") !== "N/A" && getVal(right, "condition") !== "N/A" && (
                <span className="ml-2 inline-flex items-center rounded-full bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium text-teal-700 dark:bg-teal-950/40 dark:text-teal-300">
                  Changed
                </span>
              )}
            </td>
          </tr>

          {/* Acne Severity */}
          <tr>
            <td className="p-4 font-medium text-slate-900 dark:text-slate-100">Estimated Severity</td>
            <td className="p-4 text-slate-600 dark:text-slate-400 border-l border-slate-200 dark:border-slate-800">
              {getVal(left, "severity")}
            </td>
            <td className="p-4 text-slate-600 dark:text-slate-400 border-l border-slate-200 dark:border-slate-800">
              {getVal(right, "severity")}
              {getVal(left, "severity") !== getVal(right, "severity") && getVal(left, "severity") !== "N/A" && getVal(right, "severity") !== "N/A" && (
                <span className="ml-2 inline-flex items-center rounded-full bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium text-teal-700 dark:bg-teal-950/40 dark:text-teal-300">
                  Changed
                </span>
              )}
            </td>
          </tr>

          {/* YOLO Lesion Count */}
          <tr>
            <td className="p-4 font-medium text-slate-900 dark:text-slate-100">
              YOLO Detected Lesions
            </td>
            <td className="p-4 text-slate-600 dark:text-slate-400 border-l border-slate-200 dark:border-slate-800">
              {leftYolo}
            </td>
            <td className="p-4 text-slate-600 dark:text-slate-400 border-l border-slate-200 dark:border-slate-800 flex items-center gap-2 flex-wrap">
              <span>{rightYolo}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${yoloBadgeColor()}`}>
                {yoloText()}
              </span>
            </td>
          </tr>

          {/* Safety Triage Level */}
          <tr>
            <td className="p-4 font-medium text-slate-900 dark:text-slate-100">Safety Triage Level</td>
            <td className="p-4 border-l border-slate-200 dark:border-slate-800">
              <span className={getSafetyColor(left.safetyTriage as string)}>
                {getVal(left, "safetyTriage")}
              </span>
            </td>
            <td className="p-4 border-l border-slate-200 dark:border-slate-800">
              <span className={getSafetyColor(right.safetyTriage as string)}>
                {getVal(right, "safetyTriage")}
              </span>
              {left.safetyTriage !== right.safetyTriage && (
                <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                  <AlertTriangle className="h-3 w-3" /> Changed Triage
                </span>
              )}
            </td>
          </tr>

          {/* Recommendation Profile Explanation */}
          <tr>
            <td className="p-4 font-medium text-slate-900 dark:text-slate-100">Recommendation Profile</td>
            <td className="p-4 text-xs text-slate-600 dark:text-slate-400 border-l border-slate-200 dark:border-slate-800 leading-relaxed">
              {getVal(left, "recommendationProfile", "No profile data stored.")}
            </td>
            <td className="p-4 text-xs text-slate-600 dark:text-slate-400 border-l border-slate-200 dark:border-slate-800 leading-relaxed">
              {getVal(right, "recommendationProfile", "No profile data stored.")}
            </td>
          </tr>

          {/* Product Recommendations */}
          <tr>
            <td className="p-4 font-medium text-slate-900 dark:text-slate-100">Recommended Products</td>
            <td className="p-4 text-slate-600 dark:text-slate-400 border-l border-slate-200 dark:border-slate-800">
              {leftProducts.length === 0 ? (
                <span className="text-slate-400 italic">No products selected</span>
              ) : (
                <ul className="list-disc pl-4 space-y-1 text-xs">
                  {leftProducts.map((p) => (
                    <li key={String(p.productId || p.slug)}>
                      <strong>{String(p.name)}</strong> ({String(p.category)})
                    </li>
                  ))}
                </ul>
              )}
            </td>
            <td className="p-4 text-slate-600 dark:text-slate-400 border-l border-slate-200 dark:border-slate-800">
              {rightProducts.length === 0 ? (
                <span className="text-slate-400 italic">No products selected</span>
              ) : (
                <ul className="list-disc pl-4 space-y-1 text-xs">
                  {rightProducts.map((p) => (
                    <li key={String(p.productId || p.slug)}>
                      <strong>{String(p.name)}</strong> ({String(p.category)})
                    </li>
                  ))}
                </ul>
              )}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
