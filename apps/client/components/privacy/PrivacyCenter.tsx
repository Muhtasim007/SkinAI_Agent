"use client";

import * as React from "react";
import { Lock, FileText, MessageSquare, CalendarRange, ShoppingBag, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { DataInventoryCard } from "./DataInventoryCard";
import { ConsentSettings } from "./ConsentSettings";
import { DeleteDataPanel } from "./DeleteDataPanel";
import { getPrivacySummary, updatePrivacyConsent, type UserConsentData, type PrivacySummaryData } from "@/lib/backend";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export function PrivacyCenter() {
  const auth = useAuth();
  const [summary, setSummary] = React.useState<PrivacySummaryData | null>(null);
  const [consent, setConsent] = React.useState<UserConsentData | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const fetchPrivacyData = React.useCallback(async () => {
    if (!auth.authenticated) return;

    setLoading(true);
    try {
      const res = await getPrivacySummary();
      if (res.ok) {
        setSummary(res.summary);
        setConsent(res.consent);
      }
    } catch (err) {
      if (isUnauthorizedError(err)) {
        setSummary(null);
        setConsent(null);
      } else {
        console.error("Failed to load privacy data summary", err);
        toast.error("Could not fetch privacy configuration summary.");
      }
    } finally {
      setLoading(false);
    }
  }, [auth.authenticated]);

  React.useEffect(() => {
    if (auth.loading) return;

    if (!auth.authenticated) {
      queueMicrotask(() => {
        setSummary(null);
        setConsent(null);
        setLoading(false);
      });
      return;
    }

    queueMicrotask(() => {
      fetchPrivacyData();
    });
  }, [auth.authenticated, auth.loading, fetchPrivacyData]);

  const handleUpdateConsent = async (newConsent: UserConsentData) => {
    setSaving(true);
    try {
      const res = await updatePrivacyConsent(newConsent);
      if (res.ok) {
        setConsent(res.consent);
        toast.success("Privacy consent options updated successfully.");
      } else {
        toast.error("Failed to update consent preferences.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to update consent preferences.");
    } finally {
      setSaving(false);
    }
  };

  if (auth.loading || loading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-2">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-teal-650 border-t-transparent" />
        <span className="text-xs text-slate-400">Loading privacy options and audit details...</span>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-8">
      {/* Header section */}
      <div className="flex flex-col gap-1.5 md:flex-row md:items-center justify-between border-b border-slate-100 pb-5 dark:border-slate-850">
        <div>
          <h1 className="text-xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <Lock className="h-5 w-5 text-teal-605 dark:text-teal-400" />
            Privacy & Consent Control Center
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-normal">
            Take complete control of your skincare decision-support logs. Review audit summaries, manage sharing settings, or erase data.
          </p>
        </div>
        <div className="flex items-center gap-1.5 self-start md:self-center px-3 py-1 rounded-full border border-teal-100 bg-teal-50/50 text-[11px] font-bold text-teal-700 dark:border-teal-900/30 dark:bg-teal-950/20 dark:text-teal-400 mt-2 md:mt-0">
          <ShieldCheck className="h-3.5 w-3.5" />
          Active Privacy Sandbox
        </div>
      </div>

      {/* Grid of data inventory counts */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">
          Personal Data Inventory
        </h2>
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-4">
          <DataInventoryCard
            title="Visual Reports"
            count={auth.authenticated ? summary?.reportsCount ?? 0 : "Private"}
            icon={<FileText className="h-4 w-4" />}
            description="Model-estimated skin analysis logs and generated PDF report summaries."
          />
          <DataInventoryCard
            title="Chat History"
            count={auth.authenticated ? summary?.conversationsCount ?? 0 : "Private"}
            icon={<MessageSquare className="h-4 w-4" />}
            description="Conversational prompts, tool metrics, and expert-mode chat summaries."
          />
          <DataInventoryCard
            title="Skincare Routines"
            count={auth.authenticated ? summary?.routinesCount ?? 0 : "Private"}
            icon={<CalendarRange className="h-4 w-4" />}
            description="Active morning and evening routine check plans and sunscreen schedule guidelines."
          />
          <DataInventoryCard
            title="Orders & Cart"
            count={auth.authenticated ? summary?.ordersCount ?? 0 : "Private"}
            icon={<ShoppingBag className="h-4 w-4" />}
            description="Skincare product purchases logged during sandbox cart and orders checkouts."
          />
        </div>
      </div>

      {!auth.authenticated ? <PublicPrivacyState /> : null}

      <div className="grid gap-6 grid-cols-1 md:grid-cols-2 mt-2">
        {/* Left side: Consent configurations */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/25 p-5 dark:border-slate-800 dark:bg-slate-900/10 shadow-sm backdrop-blur-md">
          {auth.authenticated && consent ? (
            <ConsentSettings
              consent={consent}
              onUpdate={handleUpdateConsent}
              saving={saving}
            />
          ) : (
            <AccountRequiredPanel title="Consent settings" />
          )}
        </div>

        {/* Right side: Delete/Erase logs */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/25 p-5 dark:border-slate-800 dark:bg-slate-900/10 shadow-sm backdrop-blur-md">
          {auth.authenticated ? (
            <DeleteDataPanel onRefreshSummary={fetchPrivacyData} />
          ) : (
            <AccountRequiredPanel title="Data deletion controls" />
          )}
        </div>
      </div>
    </div>
  );
}

function isUnauthorizedError(error: unknown) {
  if (!(error instanceof Error)) return false;
  return error.message.includes('"error":"unauthorized"') || error.message.includes("Login required");
}

function PublicPrivacyState() {
  return (
    <div className="rounded-2xl border border-teal-200 bg-teal-50/60 p-4 text-sm leading-6 text-teal-950 dark:border-teal-900/50 dark:bg-teal-950/25 dark:text-teal-100">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold">Public privacy overview</h2>
          <p className="mt-1 text-xs leading-5">
            Sign in to review account-specific inventory counts, consent choices, and data deletion controls. This public page does not fetch private account data.
          </p>
        </div>
        <Link href="/login?next=%2Fprivacy-center">
          <Button size="sm" className="rounded-full bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-400 dark:text-slate-950">
            Sign in for controls
          </Button>
        </Link>
      </div>
    </div>
  );
}

function AccountRequiredPanel({ title }: { title: string }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-slate-850 dark:text-slate-100">{title}</h3>
      <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
        Account-specific privacy controls require a signed-in session so actions stay scoped to the correct user.
      </p>
      <Link href="/login?next=%2Fprivacy-center">
        <Button variant="outline" size="sm" className="rounded-full">
          Sign in
        </Button>
      </Link>
    </div>
  );
}
