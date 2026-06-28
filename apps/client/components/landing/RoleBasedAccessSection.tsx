"use client";

import Link from "next/link";
import { Users, Sliders, Activity, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AuthUser } from "@/lib/backend";

export function RoleBasedAccessSection({ user }: { user: AuthUser | null }) {
  const roles = [
    {
      icon: Users,
      title: "Users",
      desc: "Interact with the AI assistant, build routines, manage carts, checkout sandbox orders, and export PDF skin summaries.",
      badge: "Public Access",
    },
    {
      icon: Sliders,
      title: "Administrators",
      desc: "Override product prices/stocks, disable unsafe SKUs, modify user roles/account statuses, and view audit events logs.",
      badge: "Admin Role Required",
    },
    {
      icon: Activity,
      title: "Researchers",
      desc: "Monitor anonymized metrics, inspect LLM hallucination rates, trace agent tool durations, and record evaluation logs.",
      badge: "Researcher Role Required",
    },
  ];

  return (
    <section className="py-16 border-t border-slate-200/50 dark:border-slate-800/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-10">
        <div className="max-w-2xl mx-auto space-y-3">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Role-Based Access Boundaries
          </h2>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
            System security is enforced using three user roles, each restricted to specific backend database privileges.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3 text-left">
          {roles.map((r, i) => {
            const Icon = r.icon;
            return (
              <div
                key={i}
                className="flex flex-col justify-between rounded-3xl border border-slate-200/70 bg-white/70 p-6 shadow-sm dark:border-slate-800/60 dark:bg-slate-950/70"
              >
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider rounded-full bg-slate-100 dark:bg-slate-900 px-2.5 py-0.5 text-slate-500">
                      {r.badge}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{r.title}</h3>
                  <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">{r.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Dynamic CTA box */}
        <div className="max-w-xl mx-auto rounded-3xl border border-slate-200 bg-white/50 p-5 dark:border-slate-800 dark:bg-slate-950/50 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-left">
            {user ? (
              <>
                <div className="text-xs font-bold">Authenticated as {user.name}</div>
                <div className="text-[10px] text-slate-400">Your role: <span className="font-mono uppercase font-bold text-teal-600 dark:text-teal-400">{user.role}</span></div>
              </>
            ) : (
              <>
                <div className="text-xs font-bold">Ready to explore?</div>
                <div className="text-[10px] text-slate-400">Register as a normal user to test analysis features.</div>
              </>
            )}
          </div>
          <div>
            {user ? (
              user.role === "admin" ? (
                <Link href="/admin">
                  <Button size="sm" className="rounded-full bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950">
                    Open Admin Dashboard
                    <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Button>
                </Link>
              ) : user.role === "researcher" ? (
                <Link href="/agent-ops">
                  <Button size="sm" className="rounded-full bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950">
                    Open AgentOps Workspace
                    <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Button>
                </Link>
              ) : (
                <Link href="/chat">
                  <Button size="sm" className="rounded-full bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950">
                    Open App Chat
                    <ArrowRight className="ml-1.5 h-4 w-4" />
                  </Button>
                </Link>
              )
            ) : (
              <Link href="/register">
                <Button size="sm" className="rounded-full bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950">
                  Create Free Account
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
