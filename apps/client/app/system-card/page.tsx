"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Shield, Sliders, CheckSquare, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SystemCardPage() {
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
            <Link href="/limitations">
              <Button variant="outline" size="sm">Limitations</Button>
            </Link>
          </div>
        </div>

        {/* Hero Header */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 flex items-start gap-4">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-400 shrink-0">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">System Card</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Technical outline of the safety filters, grounding layers, and data privacy boundaries built into the system.
            </p>
          </div>
        </div>

        {/* Interactive workflow design */}
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-md dark:border-slate-800 dark:bg-slate-900 space-y-6">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Sliders className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            System Pipeline Architecture
          </h2>
          
          <div className="space-y-4">
            {/* Step 1 */}
            <div className="flex gap-4 items-start">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-teal-100 text-teal-700 font-bold text-sm shrink-0 dark:bg-teal-950/60 dark:text-teal-300">1</div>
              <div>
                <h3 className="font-semibold text-sm">Face Gatekeeper v2 Triage</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Inspects resolution, illumination, blur, and face counts of user images to block bad captures before model evaluation.
                </p>
              </div>
            </div>

            {/* Step 2 */}
            <div className="flex gap-4 items-start">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-teal-100 text-teal-700 font-bold text-sm shrink-0 dark:bg-teal-950/60 dark:text-teal-300">2</div>
              <div>
                <h3 className="font-semibold text-sm">Clinical Safety Triage</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Detects potential high-risk dermatological conditions (suspicious moles, bleeding wounds) and issues strict referral messages.
                </p>
              </div>
            </div>

            {/* Step 3 */}
            <div className="flex gap-4 items-start">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-teal-100 text-teal-700 font-bold text-sm shrink-0 dark:bg-teal-950/60 dark:text-teal-300">3</div>
              <div>
                <h3 className="font-semibold text-sm">LLM Generation with Grounding checks</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Uses in-context product and ingredient parameters. The Hallucination Guard verifies every suggested product match.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Section: Privacy and compliance */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Eye className="h-5 w-5 text-teal-600" />
            Privacy & Non-Exposure Audit
          </h2>
          <div className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 space-y-2">
            <p>
              Privacy protection is natively embedded in the application database layer:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Zero Image Storage Policy:</strong> Raw uploaded face images are parsed in temporary memory and immediately discarded. No base64 strings or object URLs exist inside MongoDB.</li>
              <li><strong>Auditable Compliance:</strong> Administrators run verify scripts regularly to catch accidental exposures of private user keys or hashes.</li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-slate-400">
          This system overview highlights our commitment to responsible AI deployment and protected data practices.
        </div>
      </div>
    </div>
  );
}
