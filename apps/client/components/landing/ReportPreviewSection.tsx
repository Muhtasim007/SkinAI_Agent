"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ReportPreviewSection({ user }: { user: AuthUser | null }) {
  const ctaHref = user ? "/chat" : "/register";

  return (
    <section id="reports" className="py-16 border-t border-slate-200/50 dark:border-slate-800/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-10">
        <div className="max-w-2xl mx-auto space-y-3">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Clinical-Style Reports Preview
          </h2>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
            Generate and export fully detailed, non-diagnostic skin reports. See below for a preview of the report structure.
          </p>
        </div>

        {/* Mock Report Card */}
        <div className="max-w-3xl mx-auto rounded-[32px] border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-950 p-5 sm:p-8 text-left space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Skincare Guidance Record</div>
              <div className="text-lg font-bold font-mono mt-0.5">REP-827361-912</div>
            </div>
            <div className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 dark:bg-teal-950/40 dark:text-teal-300">
              Generated: Just Now
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            {/* Visual Analysis Summary */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">1. Visual Analysis Summary</h3>
              <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-4 dark:border-slate-800/50 dark:bg-slate-900/40 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400 font-medium">Model Skin Type Estimate</span>
                  <span className="font-bold">Oily / Sensitive</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-medium">Model Condition Estimate</span>
                  <span className="font-bold">Mild Acne (Moderate Pores)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-medium">API Source Status</span>
                  <span className="font-mono text-[10px] text-teal-600 dark:text-teal-400">skinType=success; condition=success</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 font-medium">Upload File Metadata</span>
                  <span className="text-[10px] font-mono text-slate-500">face_crop_jpeg (142 KB)</span>
                </div>
              </div>
            </div>

            {/* Safety Triage */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">2. Safety Triage Level</h3>
              <div className="rounded-2xl border border-teal-100 bg-teal-50/20 p-4 dark:border-teal-900/20 dark:bg-teal-950/20 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-teal-800 dark:text-teal-300">
                  <ShieldAlert className="h-4 w-4" />
                  <span>MODERATE_RISK</span>
                </div>
                <p className="text-[11px] leading-5 text-slate-500">
                  Model indicates mild acne lesions. System applies safety filters: active retinols and exfoliating acids are restricted. Basic daily hydration and sun protection recommended.
                </p>
              </div>
            </div>
          </div>

          {/* Routine Guidance */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">3. Suggested Skincare Routine</h3>
            <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-4 dark:border-slate-800/50 dark:bg-slate-900/40 grid gap-4 sm:grid-cols-2 text-xs">
              <div className="space-y-1">
                <div className="font-bold text-teal-700 dark:text-teal-300">Morning Routine</div>
                <ul className="list-disc list-inside space-y-1 text-slate-500 leading- relaxed">
                  <li>Gentle Purifying Cleanser (pH Balanced)</li>
                  <li>Oil-free Hydrating Gel Moisturizer</li>
                  <li>Zinc Oxide SPF 30 Sunscreen</li>
                </ul>
              </div>
              <div className="space-y-1">
                <div className="font-bold text-teal-700 dark:text-teal-300">Evening Routine</div>
                <ul className="list-disc list-inside space-y-1 text-slate-500 leading-relaxed">
                  <li>Gentle Purifying Cleanser</li>
                  <li>Soothing Barrier Recovery Cream</li>
                  <li>Spot Clarifying Gel (Acne-prone skin slot)</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Privacy & Legal disclaimer */}
          <div className="text-[10px] text-slate-400 dark:text-slate-500 leading-relaxed space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4">
            <div className="font-semibold text-slate-500">Privacy Notice & Clinical Disclaimer</div>
            <p>
              The system does not retain raw facial image binary, base64 image data, or local file paths. Previews are processed in temporary memory and deleted instantly. Recommendations are non-diagnostic, provided for informational skincare support, and do not replace a dermatologist or licensed clinician.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 pt-2 justify-center sm:justify-start">
            <Link href={ctaHref}>
              <Button size="sm" className="rounded-full bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-500">
                Generate Your Report
              </Button>
            </Link>
            <a href="#safety">
              <Button size="sm" variant="outline" className="rounded-full">
                Learn About Privacy
              </Button>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin" | "researcher";
};
