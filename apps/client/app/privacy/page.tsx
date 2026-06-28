"use client";

import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.12),transparent_38%),linear-gradient(180deg,#f8fafc,#f1f7f6)] p-6 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.08),transparent_38%),linear-gradient(180deg,#020617,#0e1526)] dark:text-slate-100 flex items-center justify-center">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl dark:border-slate-800 dark:bg-slate-950/80 space-y-6">
        <header className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300">
            <Shield className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold">Privacy Policy</h1>
            <p className="text-[11px] text-slate-400">SkinAgent AI Research Prototype Privacy Guardrails</p>
          </div>
        </header>

        <section className="space-y-4 text-xs leading-6 text-slate-600 dark:text-slate-400">
          <div>
            <h2 className="font-bold text-slate-800 dark:text-slate-200">1. Image Data Processing</h2>
            <p className="mt-1">
              SkinAgent AI is designed with privacy-first image handling. Uploaded facial images are loaded in local client memory for face detection and visual feature extraction. We do not store raw image files, base64 binary strings, object URLs, or face crops in our database or file systems. Raw images are discarded immediately after parameter analysis.
            </p>
          </div>

          <div>
            <h2 className="font-bold text-slate-800 dark:text-slate-200">2. Persistent Skincare Records</h2>
            <p className="mt-1">
              The system retains generated analysis summaries (estimated skin type, risk levels, parameter scores), conversation histories, user preference selections, carts, and sandbox order checkout records. All data is scoped to your user account and isolated from other users.
            </p>
          </div>

          <div>
            <h2 className="font-bold text-slate-800 dark:text-slate-200">3. Cookies & Security</h2>
            <p className="mt-1">
              We use HttpOnly, SameSite=Lax cookies to protect sessions. Session tokens are not stored in localStorage.
            </p>
          </div>

          <div className="rounded-xl border border-teal-200 bg-teal-50/20 p-4 dark:border-teal-900/30 dark:bg-teal-950/20 text-[11px]">
            <span className="font-bold text-teal-800 dark:text-teal-300">Non-diagnostic note:</span> SkinAgent AI recommendations are skincare decision-support guidelines for testing prototype guardrails and do not replace professional dermatological care.
          </div>
        </section>

        <div className="flex justify-start">
          <Link href="/">
            <Button variant="outline" size="sm" className="rounded-full">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
