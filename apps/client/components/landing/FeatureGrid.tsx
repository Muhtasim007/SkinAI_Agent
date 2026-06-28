"use client";

import {
  Camera,
  ShieldAlert,
  Database,
  SearchCode,
  HeartHandshake,
  FileSpreadsheet,
  ShoppingCart,
  Terminal,
} from "lucide-react";

export function FeatureGrid() {
  const features = [
    {
      icon: Camera,
      title: "Multimodal Skin Analysis",
      desc: "Get model-estimated visual skin insights and parameters from facial uploads safely.",
    },
    {
      icon: ShieldAlert,
      title: "Safety Triage",
      desc: "Pre-recommendation classification to detect risk levels and recommend doctor consultations first if needed.",
    },
    {
      icon: Database,
      title: "LLM-Grounded Recommendations",
      desc: "Recommendations are fully grounded in the product database inventory to ensure accuracy.",
    },
    {
      icon: SearchCode,
      title: "Product Hallucination Guard",
      desc: "Filters out non-existent, hallucinated, or unseeded catalog product recommendations automatically.",
    },
    {
      icon: HeartHandshake,
      title: "Safety Recommendation Guard",
      desc: "Blocks active treatments or conflicting ingredients for sensitive skin types, enforcing gentle care.",
    },
    {
      icon: FileSpreadsheet,
      title: "Clinical-Style Reports & PDFs",
      desc: "Generate comprehensive reports showing analysis stats, selected routines, and print-ready PDFs.",
    },
    {
      icon: ShoppingCart,
      title: "Carts & Orders Persistence",
      desc: "Protected database-backed cart operations, sandbox checkouts, and historical order tracking.",
    },
    {
      icon: Terminal,
      title: "Agent Trace Replays",
      desc: "Expose real-time transparency traces of agent tool calls, filters, and safety rules triggered.",
    },
  ];

  return (
    <section id="features" className="py-16 border-t border-slate-200/50 dark:border-slate-800/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-10">
        <div className="max-w-2xl mx-auto space-y-3">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Engineered Skincare Guardrails
          </h2>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
            SkinAgent AI surrounds the generative LLM with robust database grounding, safety filters, and privacy preservation features.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-left">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <div
                key={i}
                className="rounded-3xl border border-slate-200/70 bg-white/70 p-5 shadow-sm transition hover:shadow-md dark:border-slate-800/60 dark:bg-slate-950/70"
              >
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-bold text-slate-900 dark:text-white">{f.title}</h3>
                <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
