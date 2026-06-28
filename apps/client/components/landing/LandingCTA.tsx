"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AuthUser } from "@/lib/backend";

export function LandingCTA({ user }: { user: AuthUser | null }) {
  return (
    <section className="px-4 pb-24 pt-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl text-center">
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-teal-700 dark:text-teal-300">Ready when you are</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-normal text-slate-950 dark:text-white sm:text-5xl">
          Start with a question or a privacy-safe scan workflow
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-600 dark:text-slate-300">
          Use SkinAgent for non-diagnostic visual analysis, evidence-informed product support, and clinical-style reports that preserve image privacy.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href={user ? "/chat" : "/register"}>
            <Button className="h-11 rounded-full bg-teal-600 px-5 text-white hover:bg-teal-700 dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-300">
              {user ? "Open SkinAgent" : "Create account"}
              <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </Link>
          <Link href="/model-card">
            <Button variant="outline" className="h-11 rounded-full bg-white/70 px-5 dark:bg-slate-950/40">
              Review model card
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
