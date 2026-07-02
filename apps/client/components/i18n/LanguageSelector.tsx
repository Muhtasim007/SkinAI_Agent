"use client";

import { Check } from "lucide-react";
import { useTranslation, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useLanguagePreference } from "@/hooks/useLanguagePreference";

const LANGUAGE_OPTIONS: Array<{
  value: Locale;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    value: "en",
    label: "English",
    shortLabel: "EN",
    description: "English UI labels",
  },
  {
    value: "bn",
    label: "বাংলা",
    shortLabel: "BN",
    description: "Bangla UI labels",
  },
  {
    value: "banglish",
    label: "Banglish",
    shortLabel: "MIX",
    description: "Bangla-English mixed UI",
  },
];

export function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { locale } = useTranslation();
  const { setLanguage } = useLanguagePreference();

  return (
    <div className={cn("grid w-full min-w-0 gap-2", compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-3")}>
      {LANGUAGE_OPTIONS.map((option) => {
        const active = locale === option.value;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => setLanguage(option.value)}
            className={cn(
              "flex min-w-0 items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40",
              active
                ? "border-teal-300 bg-teal-50 text-teal-900 shadow-sm dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-100"
                : "border-slate-200 bg-white/70 text-slate-700 hover:border-teal-200 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300 dark:hover:border-teal-900/70 dark:hover:bg-slate-900/70"
            )}
          >
            <span className="min-w-0">
              <span className="block truncate text-xs font-semibold">{option.label}</span>
              <span className="mt-0.5 block truncate text-[10px] text-slate-500 dark:text-slate-400">
                {option.description}
              </span>
            </span>
            <span
              className={cn(
                "grid h-7 min-w-9 shrink-0 place-items-center rounded-full px-2 text-[10px] font-black tracking-wide",
                active
                  ? "bg-teal-600 text-white dark:bg-teal-300 dark:text-slate-950"
                  : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
              )}
            >
              {active ? <Check className="h-3.5 w-3.5" /> : option.shortLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
}
