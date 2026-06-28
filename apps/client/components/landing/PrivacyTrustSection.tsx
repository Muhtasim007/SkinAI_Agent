"use client";

import Link from "next/link";
import { Check, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";

const privacyItems = [
  "Raw image not stored",
  "Base64 not stored",
  "Object URL not stored",
  "Face crop not stored",
  "Local path not stored",
  "Heatmap/overlay not stored",
  "Session token not stored in localStorage",
  "Report stores privacy-safe metadata only",
];

export function PrivacyTrustSection() {
  return (
    <section id="safety" className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="rounded-3xl border border-slate-200/80 bg-white/75 p-6 shadow-xl shadow-slate-900/5 backdrop-blur dark:border-slate-800 dark:bg-slate-950/60 sm:p-8">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300">
                <LockKeyhole className="h-5 w-5" />
              </div>
              <p className="mt-6 text-xs font-bold uppercase tracking-[0.24em] text-teal-700 dark:text-teal-300">Privacy by design</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-normal text-slate-950 dark:text-white sm:text-4xl">
                Session-only images, durable metadata
              </h2>
              <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
                XAI image outputs are generated on demand for the active session only. Saved reports keep privacy-safe metadata so old reports cannot regenerate overlays.
              </p>
              <Link href="/privacy-center">
                <Button className="mt-6 rounded-full bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-300">
                  Read privacy notes
                </Button>
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {privacyItems.map((item) => (
                <div key={item} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/70">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-200">
                    <Check className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
