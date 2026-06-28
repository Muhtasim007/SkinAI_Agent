"use client";

import Link from "next/link";
import { Sparkles } from "lucide-react";

export function LandingFooter() {
  return (
    <footer className="border-t border-slate-200/60 bg-white/50 py-10 dark:border-slate-800/40 dark:bg-slate-950/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-900 pb-6 text-left">
          
          {/* Logo & Tagline */}
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950">
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="font-bold text-slate-900 dark:text-white text-sm">SkinAgent AI</span>
            </div>
            <p className="text-[11px] text-slate-400">Non-diagnostic AI skincare analysis and shopping assistant</p>
          </div>

          {/* Links */}
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Link href="/login" className="hover:text-teal-650 dark:hover:text-teal-400">Login</Link>
            <Link href="/register" className="hover:text-teal-650 dark:hover:text-teal-400">Register</Link>
            <Link href="/privacy" className="hover:text-teal-650 dark:hover:text-teal-400">Privacy Policy</Link>
            <Link href="/security" className="hover:text-teal-650 dark:hover:text-teal-400">Security Notes</Link>
            <Link href="/about" className="hover:text-teal-650 dark:hover:text-teal-400">About Prototype</Link>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="text-[10px] text-slate-400 dark:text-slate-500 leading-relaxed max-w-3xl mx-auto">
          <p>
            Disclaimer: This research prototype provides non-diagnostic skincare guidance and does not replace a dermatologist or licensed clinician. It is not a medical device. Recommendations are derived from synthetic catalog formulations and represent a demonstration of AI reasoning guardrails.
          </p>
          <p className="mt-2">
            © {new Date().getFullYear()} SkinAgent AI Research Project. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
