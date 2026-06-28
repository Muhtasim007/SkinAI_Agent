"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, Info, FileText, ArrowLeft, BrainCircuit } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ModelCardPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Navigation / Header */}
        <div className="flex items-center justify-between">
          <Link href="/chat">
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Back to Chat
            </Button>
          </Link>
          <div className="flex gap-2">
            <Link href="/system-card">
              <Button variant="outline" size="sm">System Card</Button>
            </Link>
            <Link href="/limitations">
              <Button variant="outline" size="sm">Limitations</Button>
            </Link>
          </div>
        </div>

        {/* Hero Header */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 flex items-start gap-4">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-400 shrink-0">
            <BrainCircuit className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Model Card</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Technical details, parameters, evaluation bounds, and safety configurations of the SkinAgent AI model.
            </p>
          </div>
        </div>

        {/* Content sections */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Section 1: Overview */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <h2 className="text-lg font-semibold flex items-center gap-2 text-teal-600 dark:text-teal-400">
              <Info className="h-5 w-5" />
              Model Overview
            </h2>
            <div className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              <p><strong>Developed By:</strong> Thesis Research Team / Google DeepMind Paired Dev</p>
              <p><strong>Release Date:</strong> June 2026</p>
              <p><strong>Type:</strong> Large Language Model (LLM) backed skincare decision-support engine.</p>
              <p><strong>Intended Audience:</strong> General consumers seeking non-diagnostic skincare routine suggestions.</p>
            </div>
          </div>

          {/* Section 2: Intended Use */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <h2 className="text-lg font-semibold flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <ShieldCheck className="h-5 w-5" />
              Intended Use Boundary
            </h2>
            <div className="space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              <p>✔ Supporting consumer decisions by analyzing general skin characteristics (oiliness, dryness).</p>
              <p>✔ Grounding ingredient benefits using curated clinical evidence cards.</p>
              <p>❌ <strong>Prohibited:</strong> Diagnosing skin diseases, prescribing active pharmaceutical medications, or bypassing dermatologist consultations.</p>
            </div>
          </div>
        </div>

        {/* Section 3: Performance Constraints */}
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-md dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <h2 className="text-xl font-semibold text-slate-950 dark:text-slate-100 flex items-center gap-2">
            <FileText className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            Evaluation & Sensitivity
          </h2>
          <div className="space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <p>
              The model operates strictly on visual evidence pre-triaged by the <strong>Face Gatekeeper v2</strong>. Image capture quality greatly impacts prediction stability:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Lighting Sensitivity:</strong> Low-light or extreme shadow inputs alter estimated severity scores.</li>
              <li><strong>Resolution Bounds:</strong> Images with dimensions below 480x640 fail triage pre-filtering to protect against garbage-in-garbage-out effects.</li>
              <li><strong>Makeup Occlusions:</strong> Makeup, cosmetic foundation, or local skin covers mask underlying characteristics and may lead to incorrect support classifications.</li>
            </ul>
          </div>
        </div>

        {/* Footer info */}
        <div className="text-center text-xs text-slate-400">
          This model card is updated as new synthetic evaluation runs and model audit traces are completed.
        </div>
      </div>
    </div>
  );
}
