"use client";

import * as React from "react";

interface DataInventoryCardProps {
  title: string;
  count: number | string;
  icon: React.ReactNode;
  description: string;
}

export function DataInventoryCard({ title, count, icon, description }: DataInventoryCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/60 p-5 shadow-sm backdrop-blur-md transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-950/60 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
          {title}
        </span>
        <div className="rounded-lg bg-teal-50 p-2 text-teal-600 dark:bg-teal-955 dark:text-teal-400">
          {icon}
        </div>
      </div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {count}
        </span>
        {typeof count === "number" ? <span className="text-xs text-slate-500">records</span> : null}
      </div>
      <p className="text-xs text-slate-400 dark:text-slate-500 leading-normal mt-1">
        {description}
      </p>
    </div>
  );
}
