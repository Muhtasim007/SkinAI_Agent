"use client";

import { Activity, Database, FileWarning, ShieldCheck } from "lucide-react";

const metrics = [
  ["Image quality PASS", "82%"],
  ["Safety guard pass", "97%"],
  ["Evidence coverage", "curated"],
  ["Research export", "anonymized"],
];

const tools = [
  {
    title: "Catalog review",
    text: "Admin QA tools keep synthetic catalog ingredients and safety metadata inspectable.",
    icon: Database,
  },
  {
    title: "Safety monitoring",
    text: "Aggregate guardrail metrics help spot fallback and recommendation-safety trends.",
    icon: ShieldCheck,
  },
  {
    title: "Audit logs",
    text: "Sensitive fields are excluded while privacy-safe activity events remain traceable.",
    icon: FileWarning,
  },
];

export function RoleDashboardPreview() {
  return (
    <section className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-teal-700 dark:text-teal-300">Admin and research workspaces</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-normal text-slate-950 dark:text-white sm:text-4xl">
              Role-gated evaluation without exposing private user data
            </h2>
            <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
              Dashboards support catalog review, safety monitoring, audit logs, and anonymized evaluation metrics. The public preview uses synthetic interface data only.
            </p>
          </div>
          <div className="rounded-3xl border border-slate-200/80 bg-white/75 p-4 shadow-2xl shadow-slate-900/10 backdrop-blur dark:border-slate-800 dark:bg-slate-950/60">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="grid h-9 w-9 place-items-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300">
                  <Activity className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-slate-950 dark:text-white">Evaluation dashboard</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Illustrative role-gated preview</p>
                </div>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                anonymized
              </span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {metrics.map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/70">
                  <div className="text-[10px] uppercase tracking-[0.16em] text-slate-400">{label}</div>
                  <div className="mt-1 text-lg font-semibold text-slate-950 dark:text-white">{value}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-3">
              {tools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <div key={tool.title} className="landing-card-lift flex gap-3 rounded-2xl border border-slate-200 bg-white/80 p-3 dark:border-slate-800 dark:bg-slate-900/60">
                    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-300" />
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{tool.title}</div>
                      <div className="mt-1 text-[11px] leading-5 text-slate-500 dark:text-slate-400">{tool.text}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
