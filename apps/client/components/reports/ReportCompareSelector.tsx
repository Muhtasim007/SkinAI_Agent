"use client";

import * as React from "react";
import type { ApiRecord } from "@/lib/backend";

interface ReportCompareSelectorProps {
  label: string;
  reports: ApiRecord[];
  selectedId: string;
  onChange: (id: string) => void;
  excludeId?: string;
}

export function ReportCompareSelector({
  label,
  reports,
  selectedId,
  onChange,
  excludeId,
}: ReportCompareSelectorProps) {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </label>
      <select
        value={selectedId}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-sm transition duration-200 focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
      >
        <option value="">Select a report...</option>
        {reports
          .filter((r) => r.reportId !== excludeId)
          .map((report) => {
            const dateStr = report.generatedAt
              ? new Date(String(report.generatedAt)).toLocaleString()
              : "Unknown Date";
            const type = (report as any).skinAnalysisSummary?.skinType || (report as any).skinType || "Unknown Type";
            const condition = (report as any).skinAnalysisSummary?.estimatedCondition || (report as any).condition || "General";
            return (
              <option key={String(report.reportId)} value={String(report.reportId)}>
                {dateStr} ({type} - {condition})
              </option>
            );
          })}
      </select>
    </div>
  );
}
