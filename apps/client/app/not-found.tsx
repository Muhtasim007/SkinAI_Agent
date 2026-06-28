"use client";

import Link from "next/link";
import { Sparkles, Home, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.18),transparent_32%),linear-gradient(180deg,#f8fafc,#eef7f6)] p-4 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.16),transparent_32%),linear-gradient(180deg,#020617,#0f172a)] dark:text-slate-100 animate-fade-in">
      <section className="w-full max-w-md rounded-3xl border border-slate-200/70 bg-white/86 p-6 shadow-xl shadow-slate-950/10 backdrop-blur dark:border-slate-800 dark:bg-slate-950/78 text-center space-y-5">
        
        {/* Header Logo */}
        <div className="flex justify-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-600 text-white shadow-lg shadow-teal-600/25 dark:bg-teal-400 dark:text-slate-950">
            <Sparkles className="h-6 w-6" />
          </span>
        </div>

        {/* Text */}
        <div className="space-y-2">
          <h1 className="text-xl font-extrabold tracking-tight">Page Not Found (404)</h1>
          <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
            The page you are looking for does not exist, has been moved, or is restricted.
          </p>
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col gap-2 pt-2">
          <Link href="/">
            <Button className="w-full rounded-full bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950">
              <Home className="mr-1.5 h-4 w-4" />
              Back to Home
            </Button>
          </Link>
          <Link href="/chat">
            <Button variant="outline" className="w-full rounded-full">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Back to Chat
            </Button>
          </Link>
        </div>

      </section>
    </main>
  );
}
