"use client";

import Link from "next/link";
import { WifiOff, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function OfflinePage() {
  const handleRetry = () => {
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.08),transparent_38%),linear-gradient(180deg,#f8fafc,#f1f7f6)] p-6 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.06),transparent_38%),linear-gradient(180deg,#020617,#0e1526)] dark:text-slate-100 flex items-center justify-center">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl dark:border-slate-800 dark:bg-slate-950/80 space-y-6 backdrop-blur-md">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-teal-50 text-teal-650 dark:bg-teal-955/20 dark:text-teal-400">
          <WifiOff className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-lg font-black tracking-tight uppercase">Connection Offline</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Skincare checklists and routine logs will sync once back online.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-4 text-[11px] text-slate-450 dark:border-slate-900 dark:bg-slate-950/30 dark:text-slate-500 leading-relaxed text-left">
          <strong>Offline Mode details:</strong>
          <p className="mt-1">
            Visual analysis and conversational AI queries require active server connections to run gatekeeper checks.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Button onClick={handleRetry} className="w-full rounded-full bg-teal-650 hover:bg-teal-700 text-white text-xs h-9">
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            Retry Connection
          </Button>
          <Link href="/chat" className="w-full">
            <Button variant="outline" className="w-full rounded-full text-xs h-9">
              Back to Chat Workspace
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
