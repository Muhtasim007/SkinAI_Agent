"use client";

import React, { useState, useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { MoreFeatureGrid } from "./MoreFeatureGrid";

export function NavMoreMenu({
  userRole,
  activePanel,
  cartItemCount,
  onTogglePanel,
  onNewChat,
  onOpenCommandBar,
}: {
  userRole?: string;
  activePanel: "cart" | "reports" | "orders" | "grounding" | "preferences" | "notifications" | null;
  cartItemCount: number;
  onTogglePanel: (panel: "cart" | "reports" | "orders" | "grounding" | "preferences" | "notifications") => void;
  onNewChat: () => void;
  onOpenCommandBar?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // Close on Escape key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  const handleToggle = () => setIsOpen((prev) => !prev);

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className={cn(
          "flex h-8 items-center gap-1 rounded-full border border-transparent px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/80 dark:hover:text-white select-none",
          isOpen && "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white"
        )}
      >
        <span>More</span>
        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-300", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 origin-top-right rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-2xl backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <MoreFeatureGrid
            userRole={userRole}
            activePanel={activePanel}
            cartItemCount={cartItemCount}
            onTogglePanel={onTogglePanel}
            onNewChat={onNewChat}
            onOpenCommandBar={onOpenCommandBar}
            onSelect={() => setIsOpen(false)}
          />
        </div>
      )}
    </div>
  );
}
