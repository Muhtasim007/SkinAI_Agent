"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, AlertTriangle, Scale, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LimitationsPage() {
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
            <Link href="/model-card">
              <Button variant="outline" size="sm">Model Card</Button>
            </Link>
            <Link href="/system-card">
              <Button variant="outline" size="sm">System Card</Button>
            </Link>
          </div>
        </div>

        {/* Hero Header */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 flex items-start gap-4">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-400 shrink-0">
            <Scale className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Fairness & Limitations</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Analysis of known limitations, Fitzpatrick skin tone representation, and model biases.
            </p>
          </div>
        </div>

        {/* Fitzpatrick representation section */}
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-md dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Skin Tone & Demographics
          </h2>
          <div className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 space-y-3">
            <p>
              Like many computer vision algorithms trained on public skin health datasets, the analysis models may exhibit variance in detection sensitivity across different skin tones (Fitzpatrick skin tone scales I through VI).
            </p>
            <p>
              <strong>Mitigation Strategy:</strong> The system does not make recommendations solely based on visual classification. User self-assessments (such as questionnaire inputs, allergies, and specific routines) act as co-factors to ensure balanced recommendations regardless of estimated skin tone.
            </p>
          </div>
        </div>

        {/* Out-of-bounds guidance / dermatologist refer */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-teal-600" />
            Critical Reminders
          </h2>
          <div className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 space-y-2">
            <p>
              <strong>1. Prototype Disclaimer:</strong> This system is a research prototype built for academic purposes. It should not be used as a replacement for clinical dermatologist services.
            </p>
            <p>
              <strong>2. Patch Testing:</strong> Any active cosmetic treatment product recommended by the AI should be patch tested behind the ear or on the wrist before full facial application.
            </p>
            <p>
              <strong>3. High-Risk Scenarios:</strong> In the event of bleeding, expanding lesions, severe rash, or signs of infection, please immediately contact emergency medical care or a dermatologist.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-slate-400">
          Responsible deployment requires transparency in AI performance boundaries.
        </div>
      </div>
    </div>
  );
}
