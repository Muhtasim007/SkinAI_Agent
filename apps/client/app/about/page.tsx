"use client";

import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.12),transparent_38%),linear-gradient(180deg,#f8fafc,#f1f7f6)] p-6 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.08),transparent_38%),linear-gradient(180deg,#020617,#0e1526)] dark:text-slate-100 flex items-center justify-center">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl dark:border-slate-800 dark:bg-slate-950/80 space-y-6">
        <header className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold">About SkinAgent AI</h1>
            <p className="text-[11px] text-slate-400">Generative Skincare Assistant Prototype Workspace</p>
          </div>
        </header>

        <section className="space-y-4 text-xs leading-6 text-slate-600 dark:text-slate-400">
          <p>
            SkinAgent AI is an agentic AI skincare workspace built to demonstrate robust safety pipelines, hallucination filters, and privacy-preserving architectures.
          </p>

          <div>
            <h2 className="font-bold text-slate-800 dark:text-slate-200">Our Core Pillars</h2>
            <ul className="mt-2 list-disc list-inside space-y-1 text-slate-500 leading-relaxed">
              <li><strong className="text-slate-700 dark:text-slate-300">Grounded Reasoning:</strong> Recommendation requests trigger database catalog searches. Hallucination filters ensure suggested items are in active stock.</li>
              <li><strong className="text-slate-700 dark:text-slate-300">Absolute Privacy:</strong> Raw photo uploads are never retained. Only parameter estimates are stored in user-scoped summaries.</li>
              <li><strong className="text-slate-700 dark:text-slate-300">Safety First:</strong> Recommendation profiles limit active ingredients for skin condition risks. Safety always overrides catalog diversity or model preference.</li>
              <li><strong className="text-slate-700 dark:text-slate-300">Full Auditing:</strong> Users and administrators can audit tool calls, safety rules triggered, and session events in trace logs.</li>
            </ul>
          </div>

          <div>
            <h2 className="font-bold text-slate-800 dark:text-slate-200">Prototype Disclaimer</h2>
            <p className="mt-1">
              Skincare product recommendations are non-diagnostic, informational guides only. SkinAgent AI is not a medical device. Product inventories are synthetic simulation SKUs for prototype validation.
            </p>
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
