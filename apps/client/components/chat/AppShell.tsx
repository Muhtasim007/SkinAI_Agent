"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function AppShell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "clinical-app-bg flex h-screen flex-col overflow-hidden text-slate-950 transition-colors duration-300 dark:text-slate-100",
        className,
      )}
    >
      {children}
    </div>
  );
}
