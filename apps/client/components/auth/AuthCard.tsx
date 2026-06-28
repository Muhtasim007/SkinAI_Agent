"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";

export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.18),transparent_32%),linear-gradient(180deg,#f8fafc,#eef7f6)] p-4 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.16),transparent_32%),linear-gradient(180deg,#020617,#0f172a)] dark:text-slate-100">
      <section className="w-full max-w-md rounded-3xl border border-slate-200/70 bg-white/86 p-6 shadow-xl shadow-slate-950/10 backdrop-blur dark:border-slate-800 dark:bg-slate-950/78">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-teal-600 text-white shadow-lg shadow-teal-600/25 dark:bg-teal-400 dark:text-slate-950">
              <Sparkles className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-lg font-semibold">SkinAgent AI</span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">AI skincare assistant</span>
            </span>
          </Link>
          <Link href="/" className="text-xs font-semibold text-slate-500 hover:text-teal-600 dark:text-slate-400 dark:hover:text-teal-400">
            ← Back to home
          </Link>
        </div>
        <div className="mb-5">
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>
        {children}
        {footer ? <div className="mt-5 text-center text-sm text-slate-500 dark:text-slate-400">{footer}</div> : null}
      </section>
    </main>
  );
}
