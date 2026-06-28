"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function AgentTransparencySection({ user }: { user: AuthUser | null }) {
  const ctaHref = user ? "/chat" : "/login";

  return (
    <section className="py-16 border-t border-slate-200/50 dark:border-slate-800/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 items-center">
          
          {/* Left Visual Flowchart */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-3xl border border-slate-200 bg-white/70 p-5 shadow-md dark:border-slate-800 dark:bg-slate-950/70 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Agent Processing Pipeline</span>
                <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              </div>

              {/* Vertical flowchart steps */}
              <div className="space-y-3 relative">
                <PipelineStep label="1. Multimodal Input" desc="User uploads face photo or types questions." active />
                <PipelineStep label="2. Triage & Privacy Filter" desc="Identifies risk levels; drops raw files." active />
                <PipelineStep label="3. Database Grounding" desc="Queries the catalog for skin-compatible candidates." active />
                <PipelineStep label="4. LLM Recommendation Selection" desc="LangChain prompts model for options." active />
                <PipelineStep label="5. Hallucination & Safety Guards" desc="Verifies items are in DB and conform to safety profiles." active />
                <PipelineStep label="6. Output Generation" desc="Prepares shopping cart and clinical PDF report." active />
              </div>
            </div>
          </div>

          {/* Right Copy Column */}
          <div className="lg:col-span-6 space-y-5 text-left">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Transparent Skincare AI Agent
            </h2>
            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 leading-relaxed">
              Unlike generic chatbots that hallucinate routines or pull recommendations from untested web sources, SkinAgent AI executes a multi-stage validation pipeline grounded entirely in a verified product inventory.
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Every decision is audited, safety-triaged, and logged in our system. You can view the exact traces, API diagnostic summaries, and triggered safety rules directly in your workspace interface.
            </p>
            
            <div className="pt-2">
              <Link href={ctaHref}>
                <Button className="rounded-full bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-500">
                  Open Agent Workspace
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}

function PipelineStep({ label, desc, active }: { label: string; desc: string; active?: boolean }) {
  return (
    <div className="flex gap-3 items-start relative pl-4 border-l-2 border-slate-200 dark:border-slate-800 last:border-none">
      <div className={`absolute -left-1.5 top-1.5 h-3.5 w-3.5 rounded-full border bg-white dark:bg-slate-950 ${
        active ? "border-teal-500 bg-teal-500" : "border-slate-300"
      }`} />
      <div>
        <div className="text-xs font-bold text-slate-900 dark:text-white">{label}</div>
        <div className="text-[10px] text-slate-400 mt-0.5">{desc}</div>
      </div>
    </div>
  );
}

type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin" | "researcher";
};
