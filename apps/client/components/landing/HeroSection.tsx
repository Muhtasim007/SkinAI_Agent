"use client";

import Link from "next/link";
import { ArrowRight, ShieldCheck, Database, FileText, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AuthUser } from "@/lib/backend";

export function HeroSection({ user }: { user: AuthUser | null }) {
  const startScanHref = user ? "/chat" : "/register";

  return (
    <section className="relative overflow-hidden py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 items-center">
          
          {/* Left Text Column */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950/40 dark:text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Non-Diagnostic Skincare Assistant
            </div>
            
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl text-slate-900 dark:text-white leading-[1.1]">
              AI-Powered Skincare <br />
              <span className="bg-gradient-to-r from-teal-600 to-emerald-500 bg-clip-text text-transparent dark:from-teal-400 dark:to-emerald-300">
                Analysis & Shopping
              </span>
            </h1>
            
            <p className="text-base sm:text-lg text-slate-500 dark:text-slate-400 leading-relaxed max-w-xl">
              Upload a facial image, receive non-diagnostic model-estimated skin insights, get database-grounded product recommendations, and generate privacy-safe clinical-style reports.
            </p>
            
            {/* CTA Buttons */}
            <div className="flex flex-wrap gap-3 pt-2">
              <Link href={startScanHref}>
                <Button className="rounded-full bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-500 px-6 py-5 text-sm font-semibold shadow-md shadow-teal-600/10">
                  Start Skin Scan
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              
              {user ? (
                user.role === "admin" ? (
                  <Link href="/admin">
                    <Button variant="outline" className="rounded-full px-6 py-5 text-sm font-semibold">
                      Admin Dashboard
                    </Button>
                  </Link>
                ) : user.role === "researcher" ? (
                  <Link href="/agent-ops">
                    <Button variant="outline" className="rounded-full px-6 py-5 text-sm font-semibold">
                      AgentOps Metrics
                    </Button>
                  </Link>
                ) : (
                  <Link href="/orders">
                    <Button variant="outline" className="rounded-full px-6 py-5 text-sm font-semibold">
                      View Orders
                    </Button>
                  </Link>
                )
              ) : (
                <>
                  <Link href="/login">
                    <Button variant="outline" className="rounded-full px-6 py-5 text-sm font-semibold">
                      Sign In
                    </Button>
                  </Link>
                  <a href="#reports">
                    <Button variant="ghost" className="rounded-full px-6 py-5 text-sm font-semibold text-slate-600 dark:text-slate-400">
                      View Demo Report
                    </Button>
                  </a>
                </>
              )}
            </div>

            {/* Trust Badges */}
            <div className="border-t border-slate-200/60 dark:border-slate-800/60 pt-6 grid grid-cols-2 gap-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span>Grounded Recommendations</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span>Safety Triage Guardrails</span>
              </div>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span>Privacy-Safe Reports</span>
              </div>
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span>No Raw Image Storage</span>
              </div>
            </div>
          </div>

          {/* Right Scanner Simulation Column */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-[340px] aspect-[4/5] rounded-[40px] border border-slate-200/80 bg-white/70 p-4 shadow-xl shadow-slate-900/5 backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/70 overflow-hidden group">
              {/* Soft Face Outline SVG background */}
              <div className="absolute inset-0 flex items-center justify-center p-8 opacity-90">
                <svg viewBox="0 0 100 120" className="w-full h-full text-slate-200 dark:text-slate-800" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M50 15 C20 15 20 60 20 80 C20 95 35 110 50 110 C65 110 80 95 80 80 C80 60 80 15 50 15 Z" />
                  <path d="M35 55 Q50 65 65 55" strokeWidth="1" strokeDasharray="3 3" />
                  <circle cx="38" cy="48" r="3" fill="currentColor" />
                  <circle cx="62" cy="48" r="3" fill="currentColor" />
                </svg>
              </div>

              {/* Scanning laser line */}
              <div className="absolute left-0 right-0 h-1 bg-teal-500/80 shadow-[0_0_12px_rgba(20,184,166,0.8)] animate-scan z-10" />

              {/* Model estimated result badges popping out */}
              <div className="absolute top-8 left-6 rounded-2xl border border-slate-100 bg-white/90 px-3 py-1.5 text-[10px] font-bold shadow-sm dark:border-slate-800 dark:bg-slate-900/90 z-20">
                <span className="text-slate-400">Skin Type</span>
                <span className="block text-teal-600 dark:text-teal-400">Oily (87%)</span>
              </div>

              <div className="absolute top-20 right-6 rounded-2xl border border-slate-100 bg-white/90 px-3 py-1.5 text-[10px] font-bold shadow-sm dark:border-slate-800 dark:bg-slate-900/90 z-20">
                <span className="text-slate-400">Condition</span>
                <span className="block text-emerald-600 dark:text-emerald-400">Mild Acne (72%)</span>
              </div>

              <div className="absolute bottom-28 left-6 rounded-2xl border border-slate-100 bg-white/90 px-3 py-1.5 text-[10px] font-bold shadow-sm dark:border-slate-800 dark:bg-slate-900/90 z-20">
                <span className="text-slate-400">Triage Safety</span>
                <span className="block text-teal-600 dark:text-teal-400">LOW_RISK</span>
              </div>

              {/* Product preview overlay at bottom */}
              <div className="absolute bottom-4 left-4 right-4 rounded-3xl border border-slate-100 bg-white/95 p-3 shadow-md dark:border-slate-800 dark:bg-slate-900/95 z-20 flex gap-3 items-center">
                <div className="h-10 w-10 rounded-xl bg-teal-50 dark:bg-teal-950 flex items-center justify-center text-teal-700 dark:text-teal-300 font-bold text-xs uppercase">
                  Moist
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold">Ultra Hydrating Mist</div>
                  <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                    <span>★ 4.8</span>
                    <span>·</span>
                    <span className="text-teal-600 dark:text-teal-400">gentle_support</span>
                  </div>
                </div>
                <div className="text-xs font-bold text-teal-600 dark:text-teal-400">$18.50</div>
              </div>
            </div>
          </div>
          
        </div>
      </div>

      <style jsx global>{`
        @keyframes scan {
          0%, 100% { top: 10%; }
          50% { top: 90%; }
        }
        .animate-scan {
          animation: scan 4s ease-in-out infinite;
        }
      `}</style>
    </section>
  );
}
