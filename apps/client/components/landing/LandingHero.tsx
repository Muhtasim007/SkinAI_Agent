"use client";

import Link from "next/link";
import { ArrowRight, Database, Eye, ImageOff, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AuthUser } from "@/lib/backend";
import { AnimatedSkinScanOrb } from "./AnimatedSkinScanOrb";

const badges = [
  { label: "Non-diagnostic guidance", icon: ShieldCheck },
  { label: "Privacy-safe metadata", icon: LockKeyhole },
  { label: "Evidence-informed products", icon: Database },
  { label: "Expert View explanations", icon: Eye },
  { label: "Database-grounded recommendations", icon: Sparkles },
  { label: "No raw image storage", icon: ImageOff },
];

const heroPills = [
  "Face Gatekeeper v2",
  "Image Quality PASS",
  "Safety Triage",
  "Grad-CAM Expert",
  "Report PDF",
  "1000+ demo SKUs",
];

export function LandingHero({ user }: { user: AuthUser | null }) {
  const startHref = user ? "/chat" : "/register";

  return (
    <section className="relative isolate overflow-hidden px-4 pt-20 pb-24 sm:pt-24 lg:pt-28 landing-animated">
      <AnimatedSkinScanOrb className="absolute inset-x-0 top-28 mx-auto -z-10 opacity-60" />
      <div className="absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_50%_10%,rgba(45,212,191,0.24),transparent_55%)] -z-10" aria-hidden="true" />
      <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center text-center">
        {/* Hero top feature pills */}
        <div className="mb-8 flex flex-wrap justify-center gap-3">
          {heroPills.map((pill, index) => (
            <div
              key={pill}
              className="landing-float max-w-[180px] whitespace-normal rounded-full border border-white/70 bg-white/75 px-4 py-2 text-center text-xs font-semibold leading-snug text-slate-700 shadow-lg shadow-slate-900/5 backdrop-blur-md dark:border-slate-800/70 dark:bg-slate-950/70 dark:text-slate-200"
              style={{ animationDelay: `${index * 160}ms` }}
            >
              {pill}
            </div>
          ))}
        </div>

        {/* Small center badge */}
        <div className="mb-6 rounded-full border border-teal-200/80 bg-white/75 px-4 py-2 text-xs font-semibold text-teal-800 shadow-sm backdrop-blur dark:border-teal-900/60 dark:bg-slate-950/70 dark:text-teal-200">
          AI skincare assistant for safe, evidence-informed decisions
        </div>

        {/* Headline */}
        <h1 className="mb-6 max-w-4xl text-balance text-5xl font-semibold tracking-normal text-slate-950 dark:text-white sm:text-6xl lg:text-7xl leading-tight">
          AI-powered skincare analysis and product guidance
        </h1>
        <p className="mt-6 max-w-3xl text-pretty text-base leading-8 text-slate-600 dark:text-slate-300 sm:text-lg">
          Upload a facial image or ask a skincare question. SkinAgent provides non-diagnostic, model-estimated skincare insights, safety-aware product recommendations, and privacy-safe reports.
        </p>

        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
          <Link href={startHref}>
            <Button className="h-11 rounded-full bg-teal-600 px-5 text-white shadow-lg shadow-teal-600/20 hover:bg-teal-700 dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-300">
              Start Skin Scan
              <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </Link>
          <a href="#workflow">
            <Button variant="outline" className="h-11 rounded-full bg-white/70 px-5 backdrop-blur dark:bg-slate-950/40">
              View Demo Workflow
            </Button>
          </a>
          <a href="#safety">
            <Button variant="ghost" className="h-11 rounded-full px-5">
              Learn About Privacy
            </Button>
          </a>
        </div>

        <div className="mt-10 flex max-w-4xl flex-wrap justify-center gap-2">
          {badges.map((badge) => {
            const Icon = badge.icon;
            return (
              <div
                key={badge.label}
                className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/75 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200"
              >
                <Icon className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" />
                {badge.label}
              </div>
            );
          })}
        </div>

        <div className="mt-14 w-full max-w-5xl rounded-3xl border border-white/70 bg-white/60 p-3 shadow-2xl shadow-slate-900/10 backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/60">
          <div className="grid gap-3 md:grid-cols-4">
            {[
              ["Input gate", "Face count, blur, lighting, OOD checks"],
              ["Safety policy", "Triage-aware response and product filtering"],
              ["Report output", "Clinical-style report with Expert View context"],
              ["Commerce", "Cart, compare, sandbox checkout, user-wise orders"],
            ].map(([title, body]) => (
              <div key={title} className="landing-card-lift rounded-2xl border border-slate-200/70 bg-white/80 p-4 text-left dark:border-slate-800 dark:bg-slate-900/60">
                <div className="text-sm font-semibold text-slate-950 dark:text-white">{title}</div>
                <div className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{body}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-2xl border border-amber-200/70 bg-amber-50/70 px-4 py-3 text-xs font-semibold text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-200">
            Illustrative interface preview — not a real analysis result.
          </div>
        </div>
      </div>
    </section>
  );
}
