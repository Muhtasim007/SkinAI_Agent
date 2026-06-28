"use client";

import { UploadCloud, ShieldAlert, Cpu, ClipboardCheck } from "lucide-react";

export function HowItWorks() {
  const steps = [
    {
      num: "01",
      icon: UploadCloud,
      title: "Upload Photo or Chat",
      desc: "Provide a facial image or type your current concerns. The system analyzes parameters without diagnostics.",
    },
    {
      num: "02",
      icon: ShieldAlert,
      title: "Triage & Privacy Scan",
      desc: "Face-detection runs locally. Safety triage classifies risk levels, and raw images are instantly deleted.",
    },
    {
      num: "03",
      icon: Cpu,
      title: "Grounded Formulation Match",
      desc: "The agent searches the product database, applying strict safety filters and hallucination validation guards.",
    },
    {
      num: "04",
      icon: ClipboardCheck,
      title: "Generate Report & Order",
      desc: "Download your clinical-style PDF routine, review grounding traces, order sandbox products, and track status.",
    },
  ];

  return (
    <section id="how-it-works" className="py-16 border-t border-slate-200/50 dark:border-slate-800/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-10">
        <div className="max-w-2xl mx-auto space-y-3">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            How SkinAgent AI Works
          </h2>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
            A step-by-step look at how our assistant guides you from visual parameters to grounded, safe skincare routines.
          </p>
        </div>

        {/* Timeline Desktop horizontal timeline / Mobile vertical timeline */}
        <div className="grid gap-6 md:grid-cols-4 text-left relative">
          {steps.map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={i} className="relative group">
                {/* Horizontal line for desktop stepper connection */}
                {i < 3 && (
                  <div className="hidden md:block absolute top-7 left-14 w-full h-[2px] bg-slate-200 dark:bg-slate-800" />
                )}
                
                <div className="relative rounded-3xl border border-slate-200/70 bg-white/70 p-6 shadow-sm dark:border-slate-800/60 dark:bg-slate-950/70 z-10">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-black text-slate-200 dark:text-slate-800 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition">
                      {s.num}
                    </span>
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300">
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-slate-900 dark:text-white">{s.title}</h3>
                  <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{s.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
