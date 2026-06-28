"use client";

import { ReactNode, useEffect } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ChatPanelKey } from "./TopGlassNav";

export function RightPanelDrawer({
  activePanel,
  onClose,
  children,
}: {
  activePanel: ChatPanelKey | null;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!activePanel) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [activePanel, onClose]);

  if (!activePanel) return null;
  return (
    <aside className="absolute inset-y-16 right-0 z-30 w-full max-w-md overflow-y-auto border-l border-slate-200/70 bg-white/95 shadow-2xl shadow-slate-950/15 backdrop-blur-2xl transition dark:border-slate-800 dark:bg-slate-950/95 lg:relative lg:inset-y-0">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200/70 bg-white/85 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/85">
        <div>
          <div className="text-sm font-semibold">{panelTitle(activePanel)}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Database-backed workspace panel</div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close panel" title="Close panel">
          <X className="h-4 w-4" />
        </Button>
      </div>
      {children}
    </aside>
  );
}

function panelTitle(panel: ChatPanelKey) {
  if (panel === "cart") return "Cart and Checkout";
  if (panel === "reports") return "Reports";
  if (panel === "orders") return "Orders";
  if (panel === "preferences") return "Preferences";
  return "Diagnostics and Grounding";
}
