"use client";

import { cn } from "@/lib/utils";

type SafetyLevel = "gentle" | "moderate" | "active" | "caution" | string;

const safetyColors: Record<SafetyLevel, string> = {
  gentle:
    "border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-900/40 dark:bg-teal-950/30 dark:text-teal-300",
  moderate:
    "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-300",
  active:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300",
  caution:
    "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300",
};

function normalizeLevel(profile?: string): SafetyLevel {
  const p = (profile ?? "").toLowerCase();
  if (p.includes("gentle") || p.includes("mild") || p.includes("safe")) return "gentle";
  if (p.includes("moderate")) return "moderate";
  if (p.includes("active") || p.includes("acne")) return "active";
  if (p.includes("caution") || p.includes("high") || p.includes("risk")) return "caution";
  return "moderate";
}

/**
 * ProductSafetyBadge — shows safety profile in color-coded pill.
 * gentle=teal, moderate=blue, active=amber, caution=rose.
 */
export function ProductSafetyBadge({
  safetyProfile,
  className,
}: {
  safetyProfile?: string;
  className?: string;
}) {
  if (!safetyProfile) return null;
  const level = normalizeLevel(safetyProfile);
  const color = safetyColors[level] ?? safetyColors.moderate;

  return (
    <span
      className={cn(
        "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
        color,
        className
      )}
      title={`Safety profile: ${safetyProfile}`}
    >
      {safetyProfile}
    </span>
  );
}

/**
 * ConsultationFirstBadge — shown when safety triage is HIGH_RISK.
 */
export function ConsultationFirstBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300",
        className
      )}
    >
      Consultation-first
    </span>
  );
}

/**
 * UncertainResultBadge — shown when safety triage is UNCERTAIN.
 */
export function UncertainResultBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300",
        className
      )}
    >
      Result uncertain
    </span>
  );
}
