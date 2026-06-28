"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

export function WorkspaceBreadcrumb() {
  const pathname = usePathname();

  const getPageTitle = (path: string) => {
    if (path === "/chat") return "Chat Workspace";
    if (path === "/reports") return "Reports History";
    if (path === "/reports/compare") return "Report Compare";
    if (path.startsWith("/reports/")) return "Full Report Details";
    if (path === "/skin-journey") return "Skin Journey Timeline";
    if (path === "/routine") return "Routine Tracker";
    if (path === "/privacy-center") return "Privacy Center";
    if (path === "/admin") return "Admin QA Console";
    if (path === "/agent-ops") return "AgentOps Dashboard";
    if (path === "/model-card") return "Model Card";
    if (path === "/system-card") return "System Card";
    if (path === "/limitations") return "Fairness & Limitations";
    if (path === "/demo") return "Demo Control Center";
    return "Workspace";
  };

  return (
    <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 select-none">
      <span className="font-semibold text-slate-900 dark:text-slate-100">SkinAgent</span>
      <ChevronRight className="h-3 w-3 shrink-0" />
      <span className="truncate">{getPageTitle(pathname)}</span>
    </div>
  );
}
