"use client";

import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SecurityPage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.12),transparent_38%),linear-gradient(180deg,#f8fafc,#f1f7f6)] p-6 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.08),transparent_38%),linear-gradient(180deg,#020617,#0e1526)] dark:text-slate-100 flex items-center justify-center">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl dark:border-slate-800 dark:bg-slate-950/80 space-y-6">
        <header className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300">
            <Lock className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold">Security Notes</h1>
            <p className="text-[11px] text-slate-400">SkinAgent AI Cryptographic and Role Guardrails</p>
          </div>
        </header>

        <section className="space-y-4 text-xs leading-6 text-slate-600 dark:text-slate-400">
          <div>
            <h2 className="font-bold text-slate-800 dark:text-slate-200">1. Cryptographic Password Hashing</h2>
            <p className="mt-1">
              Passwords are encrypted using Argon2id with recommended parameters (19 MB memory, 2 iterations). Raw passwords are never stored in MongoDB or transmitted inside session packages.
            </p>
          </div>

          <div>
            <h2 className="font-bold text-slate-800 dark:text-slate-200">2. Session Isolation</h2>
            <p className="mt-1">
              Sessions are tracked via cryptographically random tokens stored as SHA-256 hashes in MongoDB. Browser sessions are strictly HttpOnly and SameSite=Lax.
            </p>
          </div>

          <div>
            <h2 className="font-bold text-slate-800 dark:text-slate-200">3. Safe Audit Logging</h2>
            <p className="mt-1">
              Actions (logins, checkouts, password updates) create records in `AuditLog` storing eventType, hashed IPs, userAgent details, and safe metadata. Plain text passwords, API keys, or raw system prompts are never logged.
            </p>
          </div>

          <div>
            <h2 className="font-bold text-slate-800 dark:text-slate-200">4. Role-Gated Admin Views</h2>
            <p className="mt-1">
              Administrative endpoints and pages `/admin/*` require the `admin` role and validate permissions on every database call. Last-admin lockout protection blocks demoting the last active administrator.
            </p>
          </div>
        </section>

        <div className="flex justify-start">
          <Link href="/">
            <Button variant="outline" size="sm" className="rounded-full">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
