"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Calendar, CheckCircle2, ShieldAlert } from "lucide-react";
import { ImageQualityBadge } from "@/components/chat/ImageQualityBadge";
import { SafetyTriageBadge } from "@/components/chat/SafetyTriageBadge";
import type { ApiRecord } from "@/lib/backend";

export function SkinJourneyTimeline({ reports }: { reports: ApiRecord[] }) {
  return (
    <div className="relative border-l border-slate-200 dark:border-slate-800 ml-4 pl-6 space-y-8">
      {reports.map((report) => {
        const dateStr = new Date(String(report.generatedAt)).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        });
        const timeStr = new Date(String(report.generatedAt)).toLocaleTimeString(undefined, {
          hour: "2-digit",
          minute: "2-digit",
        });

        return (
          <div key={String(report.reportId)} className="relative group">
            {/* Timeline node icon */}
            <div className="absolute -left-[31px] top-1 grid h-4 w-4 place-items-center rounded-full border-2 border-teal-600 bg-white dark:border-teal-400 dark:bg-slate-950 group-hover:bg-teal-600 dark:group-hover:bg-teal-400 transition" />

            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 rounded-2xl border border-slate-200/60 bg-slate-50/50 p-4 transition group-hover:bg-white/80 group-hover:shadow-sm dark:border-slate-800/80 dark:bg-slate-900/30 dark:group-hover:bg-slate-900/60">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-400 dark:text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{dateStr}</span>
                  <span>•</span>
                  <span>{timeStr}</span>
                  <span>•</span>
                  <span className="font-mono">{String(report.reportId)}</span>
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  <div className="text-sm font-bold text-slate-800 dark:text-slate-100 capitalize">
                    {String(report.condition || "Healthy")} / {String(report.skinType || "Normal")} skin
                  </div>
                  {Boolean(report.severity) && report.severity !== "none" && (
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-800 dark:bg-teal-950/55 dark:text-teal-300 capitalize">
                      Severity: {String(report.severity).replace(/_/g, " ")}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  {Boolean(report.yoloCount) ? (
                    <span>Model detected <strong className="text-teal-600 dark:text-teal-400 font-semibold">{String(report.yoloCount)}</strong> visual lesions. </span>
                  ) : (
                    <span>No visible active lesions detected. </span>
                  )}
                  <span>{String(report.routineSummary)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 md:self-center">
                {Boolean(report.qualityStatus) && (
                  <ImageQualityBadge status={report.qualityStatus as any} />
                )}
                {Boolean(report.safetyTriage) && (
                  <SafetyTriageBadge level={report.safetyTriage as any} />
                )}
                <Link href={`/reports/${report.reportId}`}>
                  <button className="flex items-center gap-1 text-[11px] font-bold text-teal-600 hover:text-teal-700 dark:text-teal-400 dark:hover:text-teal-300 transition">
                    View Report
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </Link>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
