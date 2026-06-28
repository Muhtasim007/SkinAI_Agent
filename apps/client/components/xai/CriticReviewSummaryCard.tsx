"use client";

import { ShieldCheck, ShieldAlert, Shield } from "lucide-react";
import { cn } from "@/lib/utils";

type CriticReview = {
  approved?: boolean;
  issueCodes?: string[];
  safeRewriteInstructions?: string[];
  rubricScore?: number;
  attemptsCount?: number;
};

export function CriticReviewSummaryCard({
  review,
  fallbackUsed,
}: {
  review?: CriticReview | null;
  fallbackUsed?: boolean;
}) {
  if (!review) return null;

  const score = review.rubricScore ?? 100;
  const isApproved = review.approved === true && !fallbackUsed;

  // Determine styling based on score and fallback
  let signalColor = "text-emerald-600 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-950/20 dark:border-emerald-800/50";
  let Icon = ShieldCheck;
  let signalText = "Approved / Green Signal";

  if (fallbackUsed || score < 50) {
    signalColor = "text-rose-600 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-950/20 dark:border-rose-800/50";
    Icon = ShieldAlert;
    signalText = fallbackUsed ? "Safety Override (Conservative Fallback Applied)" : "Rejected / Red Signal";
  } else if (!isApproved || score < 85) {
    signalColor = "text-amber-600 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-950/20 dark:border-amber-800/50";
    Icon = Shield;
    signalText = "Wording Flagged / Yellow Signal";
  }

  return (
    <div className={cn("rounded-2xl border p-4 text-xs space-y-3 backdrop-blur-sm", signalColor)}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon className="h-5 w-5 shrink-0" />
          <div>
            <h3 className="font-bold text-sm tracking-wide uppercase">Reflective Safety Critic</h3>
            <p className="text-[10px] opacity-80">{signalText}</p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-lg font-extrabold">{score}</span>
          <span className="text-[10px] opacity-70">/100</span>
        </div>
      </div>

      {review.issueCodes && review.issueCodes.length > 0 && (
        <div className="space-y-1">
          <p className="font-semibold opacity-90">Flagged Issue Codes:</p>
          <div className="flex flex-wrap gap-1">
            {review.issueCodes.map((code) => (
              <span
                key={code}
                className="rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-mono text-slate-800 border border-slate-200/50 dark:bg-black/40 dark:text-slate-300 dark:border-slate-800/80"
              >
                {code}
              </span>
            ))}
          </div>
        </div>
      )}

      {review.safeRewriteInstructions && review.safeRewriteInstructions.length > 0 && (
        <div className="space-y-1 bg-white/40 p-2.5 rounded-xl border border-white/20 dark:bg-black/10 dark:border-black/20">
          <p className="font-semibold opacity-90">Self-Correction Feedback ({review.attemptsCount || 1} attempts):</p>
          <ul className="list-inside list-disc space-y-1 leading-5 opacity-90">
            {review.safeRewriteInstructions.map((inst, i) => (
              <li key={i}>{inst}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
