"use client";

import * as React from "react";
import { AlertTriangle, Award, CheckCircle2, ShieldAlert } from "lucide-react";
import type { ApiRecord } from "@/lib/backend";

export function SkinJourneyMetricCards({ summary }: { summary: ApiRecord }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Card
        title="Total Reports"
        value={String(summary.totalReports ?? 0)}
        subtitle={`First: ${formatDate(summary.firstReportAt)}`}
        icon={<Award className="h-4 w-4 text-teal-600 dark:text-teal-400" />}
      />
      <Card
        title="Latest Safety Triage"
        value={String(summary.latestSafetyTriage || "LOW_RISK")}
        subtitle={
          summary.latestSafetyTriage === "HIGH_RISK"
            ? "Requires clinical consult"
            : "Supportive advice active"
        }
        icon={<ShieldAlert className={summary.latestSafetyTriage === "HIGH_RISK" ? "h-4 w-4 text-red-500" : "h-4 w-4 text-emerald-500"} />}
      />
      <Card
        title="Latest Skin Condition"
        value={String(summary.latestCondition || "Normal").replace(/_/g, " ")}
        subtitle={summary.latestSeverity ? `Severity: ${String(summary.latestSeverity).replace(/_/g, " ")}` : "No active severity"}
        icon={<CheckCircle2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />}
        capitalizeValue
      />
      <Card
        title="Input Warnings / Failures"
        value={`${Number(summary.qualityWarningCount ?? 0)} Warnings`}
        subtitle="Stale light/blur flags"
        icon={<AlertTriangle className="h-4 w-4 text-amber-500" />}
      />
    </div>
  );
}

function Card({
  title,
  value,
  subtitle,
  icon,
  capitalizeValue = false,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  capitalizeValue?: boolean;
}) {
  return (
    <div className="rounded-3xl border border-slate-200/70 bg-white/80 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/72">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          {title}
        </span>
        {icon}
      </div>
      <div className="mt-2 flex flex-col">
        <span className={`text-xl font-bold ${capitalizeValue ? "capitalize" : ""}`}>{value}</span>
        <span className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">{subtitle}</span>
      </div>
    </div>
  );
}

function formatDate(val: unknown) {
  if (!val) return "N/A";
  return new Date(String(val)).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}
