"use client";

import * as React from "react";
import { X } from "lucide-react";
import { MoreFeatureGrid } from "./MoreFeatureGrid";

type ChatPanelKey = "cart" | "reports" | "orders" | "grounding" | "preferences" | "notifications";

export function MobileMoreSheet({
  open,
  userRole,
  activePanel,
  cartItemCount,
  unreadNotificationsCount,
  onClose,
  onTogglePanel,
  onNewChat,
  onOpenCommandBar,
}: {
  open: boolean;
  userRole?: string;
  activePanel: ChatPanelKey | null;
  cartItemCount: number;
  unreadNotificationsCount: number;
  onClose: () => void;
  onTogglePanel: (panel: ChatPanelKey) => void;
  onNewChat: () => void;
  onOpenCommandBar?: () => void;
}) {
  React.useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] md:hidden" role="dialog" aria-modal="true" aria-label="More features">
      <button
        type="button"
        aria-label="Close more features"
        className="absolute inset-0 bg-slate-950/30 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="absolute inset-x-3 bottom-20 mx-auto w-[calc(100vw-1.5rem)] max-w-md max-h-[82vh] overflow-hidden rounded-3xl border border-slate-200/80 bg-white/95 shadow-2xl shadow-slate-900/20 backdrop-blur-2xl dark:border-slate-800 dark:bg-slate-950/95 overflow-x-hidden">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/70 px-4 py-3 dark:border-slate-800">
          <div>
            <h2 className="text-sm font-semibold text-slate-950 dark:text-slate-100">More features</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Open tools without switching panels until you choose one.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Close more features"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[calc(82vh-4.5rem)] overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] overflow-x-hidden">
          <MoreFeatureGrid
            userRole={userRole}
            activePanel={activePanel}
            cartItemCount={cartItemCount}
            unreadNotificationsCount={unreadNotificationsCount}
            onTogglePanel={onTogglePanel}
            onNewChat={onNewChat}
            onOpenCommandBar={onOpenCommandBar}
            onSelect={onClose}
          />
        </div>
      </div>
    </div>
  );
}
