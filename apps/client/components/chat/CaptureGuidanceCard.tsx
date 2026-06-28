"use client";

import * as React from "react";
import { Sun, Users, VideoOff, ShieldAlert, Sparkles, ScanFace, X } from "lucide-react";

export function CaptureGuidanceCard({ onDismiss }: { onDismiss?: () => void }) {
  return (
    <div className="relative rounded-2xl border border-teal-100 bg-teal-50/50 p-4 text-xs text-teal-950/90 dark:border-teal-900/40 dark:bg-teal-950/20 dark:text-teal-200">
      {onDismiss ? (
        <button
          type="button"
          aria-label="Dismiss face capture guidance"
          onClick={onDismiss}
          className="absolute right-3 top-3 rounded-full p-1 text-teal-700/60 hover:bg-teal-100 hover:text-teal-900 dark:text-teal-400/60 dark:hover:bg-teal-950 dark:hover:text-teal-200 transition-colors"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      ) : null}
      <div className="flex items-center gap-2 font-semibold text-teal-800 dark:text-teal-300 mb-2">
        <ScanFace className="h-4 w-4" />
        <span>Face Capture / Upload Guidance</span>
      </div>
      <p className="mb-3 text-[11px] text-teal-900/80 dark:text-teal-200/80">
        To obtain a high-quality model-estimated visual analysis, please follow these guidelines before uploading:
      </p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <Guideline icon={<Sun className="h-3.5 w-3.5" />} text="Use natural even light (avoid shadows)" />
        <Guideline icon={<Users className="h-3.5 w-3.5" />} text="Keep only one face visible" />
        <Guideline icon={<VideoOff className="h-3.5 w-3.5" />} text="Avoid blur and hold camera steady" />
        <Guideline icon={<ShieldAlert className="h-3.5 w-3.5" />} text="Remove extreme filters/heavy makeup" />
      </div>
      <p className="mt-3 text-[10px] text-teal-700/70 dark:text-teal-400/70 italic">
        * Note: The visual assessment is a non-diagnostic visual analysis for skincare estimation and does not replace professional care.
      </p>
    </div>
  );
}

function Guideline({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex items-center gap-2 text-teal-900/90 dark:text-teal-200/90">
      <div className="text-teal-700 dark:text-teal-400 shrink-0">{icon}</div>
      <span>{text}</span>
    </div>
  );
}
