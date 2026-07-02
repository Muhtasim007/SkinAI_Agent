"use client";

import * as React from "react";
import Link from "next/link";
import { Settings, Shield, LogOut, Sun, Moon, Globe } from "lucide-react";
import { LanguageSelector } from "../i18n/LanguageSelector";
import { isAdminUser } from "@/lib/auth/isAdminUser";

type ChatPanelKey = "cart" | "reports" | "orders" | "grounding" | "preferences" | "notifications";

export function UserMenu({
  user,
  demoMode,
  theme,
  onToggleTheme,
  onTogglePanel,
  onLogout,
}: {
  user?: { name?: string; email?: string; role?: string } | null;
  demoMode?: boolean;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onTogglePanel: (panel: ChatPanelKey) => void;
  onLogout: () => void;
}) {
  const [isOpen, setIsOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  React.useEffect(() => {
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  const getInitials = (name?: string) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  const name = demoMode ? "Demo User" : user?.name || "User Account";
  const email = demoMode ? "demo@thesis.local" : user?.email || "";
  const role = user?.role || "user";

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className="flex min-w-0 select-none items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50/50 p-1 pr-3 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:bg-slate-800"
      >
        <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-teal-600 text-[10px] font-bold text-white dark:bg-teal-400 dark:text-slate-950">
          {getInitials(name)}
        </div>
        <div className="hidden min-w-0 text-left md:block">
          <div className="max-w-[80px] truncate text-[11px] font-bold leading-none text-slate-800 dark:text-slate-200">
            {name}
          </div>
          <div className="mt-0.5 text-[9px] font-medium uppercase leading-none tracking-wider text-slate-400 dark:text-slate-500">
            {role}
          </div>
        </div>
      </button>

      {isOpen ? (
        <div className="absolute right-0 z-50 mt-2 max-h-[calc(100vh-5rem)] w-[min(22rem,calc(100vw-1.5rem))] origin-top-right overflow-hidden overflow-y-auto rounded-3xl border border-slate-200/80 bg-white/95 p-4 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-200 dark:border-slate-800 dark:bg-slate-900/95">
          <Link
            href="/account"
            onClick={() => setIsOpen(false)}
            className="group block mb-3 border-b border-slate-100 pb-3 p-1 rounded-2xl transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 dark:border-slate-800 dark:hover:bg-slate-800"
            aria-label="Open account settings"
          >
            <div className="flex min-w-0 items-center gap-3 px-1">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-teal-50 text-sm font-bold text-teal-600 dark:bg-teal-950/40 dark:text-teal-400 group-hover:bg-teal-100 transition-colors">
                {getInitials(name)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center justify-between gap-1">
                  <span>{name}</span>
                  <span className="text-[9px] font-normal text-teal-600 dark:text-teal-400 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    View account
                  </span>
                </div>
                <div className="truncate text-[10px] text-slate-450 dark:text-slate-500">{email}</div>
                <span className="mt-1 inline-block max-w-full truncate rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {role}
                </span>
              </div>
            </div>
          </Link>

          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onTogglePanel("preferences");
              }}
              className="flex w-full min-w-0 items-center gap-3 rounded-2xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Settings className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="min-w-0 truncate">Preferences</span>
            </button>

            <Link
              href="/privacy-center"
              onClick={() => setIsOpen(false)}
              className="flex min-w-0 items-center gap-3 rounded-2xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Shield className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="min-w-0 truncate">Privacy Center</span>
            </Link>

            {!demoMode && isAdminUser(user) && (
              <>
                <Link
                  href="/admin"
                  onClick={() => setIsOpen(false)}
                  className="flex min-w-0 items-center gap-3 rounded-2xl px-3 py-2 text-[11px] font-bold text-teal-600 dark:text-teal-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Shield className="h-4 w-4 shrink-0 text-teal-500" />
                  <span className="min-w-0 truncate uppercase tracking-wider">Admin Dashboard</span>
                </Link>
                <Link
                  href="/admin/agentic"
                  onClick={() => setIsOpen(false)}
                  className="flex min-w-0 items-center gap-3 rounded-2xl px-3 py-2 text-[11px] font-bold text-teal-600 dark:text-teal-400 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Shield className="h-4 w-4 shrink-0 text-teal-500" />
                  <span className="min-w-0 truncate uppercase tracking-wider">Agentic Reliability</span>
                </Link>
              </>
            )}

            <div className="min-w-0 rounded-2xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800">
              <div className="mb-2 flex min-w-0 items-center gap-3">
                <Globe className="h-4 w-4 shrink-0 text-slate-400" />
                <span className="min-w-0 truncate">Language</span>
              </div>
              <div className="min-w-0" onClick={(event) => event.stopPropagation()}>
                <LanguageSelector compact />
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              className="flex w-full min-w-0 items-center justify-between gap-3 rounded-2xl px-3 py-2 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <div className="flex min-w-0 items-center gap-3">
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 shrink-0 text-slate-400" />
                ) : (
                  <Moon className="h-4 w-4 shrink-0 text-slate-400" />
                )}
                <span className="min-w-0 truncate">Theme Mode</span>
              </div>
              <span className="shrink-0 text-[10px] capitalize text-slate-400 dark:text-slate-500">{theme}</span>
            </button>

            <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onLogout();
                }}
                className="flex w-full min-w-0 items-center gap-3 rounded-2xl px-3 py-2 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/30 dark:text-rose-400 dark:hover:bg-rose-950/20"
              >
                <LogOut className="h-4 w-4 shrink-0 text-rose-500" />
                <span className="min-w-0 truncate">Logout</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
