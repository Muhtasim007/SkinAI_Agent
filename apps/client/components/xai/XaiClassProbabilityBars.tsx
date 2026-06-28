"use client";

import { ConfidenceBar, toPct } from "./ConfidenceBar";

const classOrder = ["Mild", "Moderate", "Severe", "Very Severe"];

export function XaiClassProbabilityBars({
  probabilities,
}: {
  probabilities?: Record<string, number>;
}) {
  if (!probabilities || !Object.keys(probabilities).length) return null;
  return (
    <div className="space-y-2 rounded-2xl border border-slate-200/70 bg-white/70 p-3 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
        Class probabilities
      </div>
      {classOrder.map((label) => (
        <ConfidenceBar
          key={label}
          label={label}
          value={`${toPct(probabilities[label]) ?? 0}%`}
          valuePct={toPct(probabilities[label])}
        />
      ))}
    </div>
  );
}
