"use client";

import type { ReactNode } from "react";
import { ArrowRight, FileText, ShieldCheck, ShoppingBag, Sparkles, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";

export function WelcomeHero({
  hasSkinAnalysis,
  onStartScan,
  onAskQuestion,
  onGenerateReport,
}: {
  hasSkinAnalysis: boolean;
  onStartScan: () => void;
  onAskQuestion: () => void;
  onGenerateReport: () => void;
}) {
  return (
    <section className="mx-auto grid min-h-[56vh] w-full max-w-6xl items-center gap-8 py-8 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="space-y-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-teal-200/70 bg-white/70 px-3 py-1 text-xs font-medium text-teal-800 shadow-sm backdrop-blur dark:border-teal-900/60 dark:bg-teal-950/30 dark:text-teal-200">
          <ShieldCheck className="h-3.5 w-3.5" />
          Non-diagnostic, privacy-safe AI skincare assistant
        </div>
        <div className="space-y-3">
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-5xl">
            AI-Powered Skincare Analysis & Shopping Assistant
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300 sm:text-base">
            Upload a facial image or ask a skincare question. The system provides non-diagnostic image-based guidance,
            database-grounded product recommendations, and privacy-safe report generation.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" className="bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-300" onClick={onStartScan}>
            <UploadCloud className="h-4 w-4" />
            Start Skin Scan
          </Button>
          <Button type="button" variant="outline" onClick={onAskQuestion}>
            <Sparkles className="h-4 w-4" />
            Ask a Question
          </Button>
          <Button type="button" variant="ghost" disabled={!hasSkinAnalysis} onClick={onGenerateReport}>
            <FileText className="h-4 w-4" />
            Generate Report
          </Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <TrustBadge icon={<ShieldCheck className="h-4 w-4" />} title="Safety gated" text="Triage-aware product filtering" />
          <TrustBadge icon={<ShoppingBag className="h-4 w-4" />} title="Database grounded" text="Products must exist in catalog" />
          <TrustBadge icon={<FileText className="h-4 w-4" />} title="Report ready" text="Clinical-style non-diagnostic PDFs" />
        </div>
      </div>

      <div className="relative mx-auto aspect-square w-full max-w-sm">
        <div className="absolute inset-0 rounded-full bg-teal-400/10 blur-3xl" />
        <div className="relative grid h-full place-items-center rounded-[2rem] border border-white/70 bg-white/55 p-8 shadow-2xl shadow-teal-950/10 backdrop-blur-2xl dark:border-slate-800/80 dark:bg-slate-950/55">
          <div className="face-scan-card">
            <div className="face-outline">
              <div className="face-eye left" />
              <div className="face-eye right" />
              <div className="face-mouth" />
              <div className="scan-line" />
              <div className="scan-dot dot-a" />
              <div className="scan-dot dot-b" />
              <div className="scan-dot dot-c" />
            </div>
          </div>
          <div className="mt-6 flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs text-teal-800 dark:border-teal-900/70 dark:bg-teal-950/50 dark:text-teal-200">
            <ArrowRight className="h-3.5 w-3.5" />
            Image metadata only, no raw image storage
          </div>
        </div>
      </div>
    </section>
  );
}

function TrustBadge({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-white/70 p-3 shadow-sm backdrop-blur dark:border-slate-800/70 dark:bg-slate-950/50">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
        <span className="text-teal-600 dark:text-teal-300">{icon}</span>
        {title}
      </div>
      <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{text}</p>
    </div>
  );
}
