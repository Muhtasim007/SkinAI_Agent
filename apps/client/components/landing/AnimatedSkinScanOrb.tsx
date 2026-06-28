"use client";

import { cn } from "@/lib/utils";

export function AnimatedSkinScanOrb({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden landing-animated", className)} aria-hidden="true">
      <div className="landing-orb-glow absolute left-1/2 top-28 h-[27rem] w-[27rem] -translate-x-1/2 rounded-full border border-teal-200/60 bg-white/35 shadow-2xl shadow-teal-900/10 backdrop-blur-2xl dark:border-teal-900/40 dark:bg-slate-900/30">
        <div className="absolute inset-8 rounded-full border border-slate-200/70 dark:border-slate-800" />
        <div className="absolute inset-16 rounded-full border border-teal-200/70 dark:border-teal-900/50" />
        <div className="landing-orbit-ring absolute inset-2 rounded-full border border-dashed border-teal-300/40 dark:border-teal-700/40" />
        <div className="absolute left-1/2 top-1/2 h-56 w-44 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[46%] border border-teal-500/50 bg-gradient-to-b from-teal-50/70 to-white/35 shadow-inner shadow-teal-500/15 dark:from-teal-950/40 dark:to-slate-950/20">
          <div className="landing-scan-line" />
          <div className="absolute left-[30%] top-[38%] h-2 w-2 rounded-full bg-teal-700/60 dark:bg-teal-300/70" />
          <div className="absolute right-[30%] top-[38%] h-2 w-2 rounded-full bg-teal-700/60 dark:bg-teal-300/70" />
          <div className="absolute bottom-[27%] left-[35%] right-[35%] h-2 rounded-full border-b border-teal-700/50 dark:border-teal-300/50" />
          <div className="landing-scan-point left-[24%] top-[26%]" />
          <div className="landing-scan-point right-[22%] top-[54%] [animation-delay:350ms]" />
          <div className="landing-scan-point bottom-[20%] left-[48%] [animation-delay:700ms]" />
        </div>
      </div>
    </div>
  );
}
