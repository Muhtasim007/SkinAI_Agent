"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrivacyCenter } from "@/components/privacy/PrivacyCenter";

export default function PrivacyCenterPage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.1),transparent_38%),linear-gradient(180deg,#f8fafc,#f1f7f6)] p-4 sm:p-6 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.06),transparent_38%),linear-gradient(180deg,#020617,#0e1526)] dark:text-slate-100 flex flex-col items-center">
      <div className="w-full max-w-5xl space-y-4">
        <div className="flex justify-start">
          <Link href="/chat">
            <Button variant="outline" size="sm" className="rounded-full shadow-sm">
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Back to Chat
            </Button>
          </Link>
        </div>
        <div className="w-full rounded-3xl border border-slate-200 bg-white/70 p-4 sm:p-8 shadow-xl dark:border-slate-800 dark:bg-slate-950/80 backdrop-blur-md">
          <PrivacyCenter />
        </div>
      </div>
    </main>
  );
}
