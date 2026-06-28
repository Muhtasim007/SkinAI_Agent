"use client";

import React, { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function NavPill({
  active,
  label,
  icon: Icon,
  badge,
  href,
  onClick,
  ariaLabel
}: {
  active: boolean;
  label: string;
  icon: React.ComponentType<any>;
  badge?: number | string;
  href?: string;
  onClick?: () => void;
  ariaLabel?: string;
}) {
  const content = (
    <>
      <Icon className={cn("h-4 w-4 shrink-0 transition-transform duration-300", active ? "text-teal-600 dark:text-teal-400 scale-110" : "text-slate-500 dark:text-slate-400 group-hover:scale-110")} />
      <span className="font-medium text-xs leading-none">{label}</span>
      {badge ? (
        <span className={cn(
          "ml-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold leading-none animate-pulse",
          active 
            ? "bg-teal-600 text-white dark:bg-teal-400 dark:text-slate-950" 
            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
        )}>
          {badge}
        </span>
      ) : null}
    </>
  );

  const className = cn(
    "group flex h-8 items-center gap-2 rounded-full border px-3 transition-all duration-300 relative select-none",
    active
      ? "border-teal-200/80 bg-teal-50/50 text-teal-800 shadow-sm dark:border-teal-900/40 dark:bg-teal-950/40 dark:text-teal-200"
      : "border-transparent text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white"
  );

  if (href) {
    return (
      <Link href={href} className={className} aria-label={ariaLabel || label} aria-current={active ? "page" : undefined}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={className} aria-label={ariaLabel || label} aria-current={active ? "page" : undefined}>
      {content}
    </button>
  );
}
