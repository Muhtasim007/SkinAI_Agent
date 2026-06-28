"use client";

import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PreferenceOnboardingCard({
  active,
  onOpenPreferences,
}: {
  active: boolean;
  onOpenPreferences: () => void;
}) {
  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white/76 p-4 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-950/60">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 font-semibold text-slate-950 dark:text-slate-100">
            <SlidersHorizontal className="h-4 w-4 text-teal-600 dark:text-teal-300" />
            {active ? "Personalization active" : "Optional personalization"}
          </h2>
          <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
            Add budget, texture, fragrance, and ingredient preferences. Safety guardrails still override personalization.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onOpenPreferences}>
          Preferences
        </Button>
      </div>
    </section>
  );
}
