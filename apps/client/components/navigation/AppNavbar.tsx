"use client";

import React from "react";
import { usePathname } from "next/navigation";
import {
  Menu,
  MessageSquare,
  FileText,
  Sparkles,
  Calendar,
  Search,
  Sparkle,
  ShoppingCart,
} from "lucide-react";
import { NavPill } from "./NavPill";
import { NavMoreMenu } from "./NavMoreMenu";
import { UserMenu } from "./UserMenu";
import { WorkspaceBreadcrumb } from "./WorkspaceBreadcrumb";
import { MobileBottomDock } from "./MobileBottomDock";
import { MobileMoreSheet } from "./MobileMoreSheet";
import { NotificationBell } from "../notifications/NotificationBell";
import { isAdminUser } from "@/lib/auth/isAdminUser";

export type ChatPanelKey = "cart" | "reports" | "orders" | "grounding" | "preferences" | "notifications";

interface AppNavbarProps {
  activePanel: ChatPanelKey | null;
  cartItemCount: number;
  hasSkinAnalysis: boolean;
  theme: "light" | "dark";
  onToggleSidebar: () => void;
  onNewChat: () => void;
  onTogglePanel: (panel: ChatPanelKey) => void;
  onToggleTheme: () => void;
  onGenerateReport?: () => void;
  unreadNotificationsCount?: number;
  user?: { name?: string; email?: string; role?: string } | null;
  demoMode?: boolean;
  onLogout: () => void;
  onOpenCommandBar?: () => void;
}

export function AppNavbar({
  activePanel,
  cartItemCount,
  hasSkinAnalysis,
  theme,
  onToggleSidebar,
  onNewChat,
  onTogglePanel,
  onToggleTheme,
  onGenerateReport,
  unreadNotificationsCount = 0,
  user,
  demoMode,
  onLogout,
  onOpenCommandBar,
}: AppNavbarProps) {
  const pathname = usePathname();
  const [mobileMoreOpen, setMobileMoreOpen] = React.useState(false);

  const primaryNavItems = [
    {
      key: "chat",
      label: "New Chat",
      shortLabel: "Chat",
      icon: MessageSquare,
      actionKey: "newChat" as const,
    },
    {
      key: "reports",
      label: "Reports",
      icon: FileText,
      panelKey: "reports" as ChatPanelKey,
    },
    {
      key: "journey",
      label: "Skin Journey",
      shortLabel: "Journey",
      icon: Sparkles,
      href: "/skin-journey",
    },
    {
      key: "routine",
      label: "Routine",
      icon: Calendar,
      href: "/routine",
    },
  ];

  const isPrimaryActive = (item: (typeof primaryNavItems)[0]): boolean => {
    if (item.href) return pathname === item.href || pathname.startsWith(item.href + "/");
    if (item.panelKey) return activePanel === item.panelKey;
    return false;
  };

  const handlePrimaryClick = (item: (typeof primaryNavItems)[0]) => {
    if (item.actionKey === "newChat") {
      onNewChat();
      return;
    }
    if (item.panelKey) {
      onTogglePanel(item.panelKey);
    }
  };

  return (
    <>
      {/* ── Main top bar ─────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/80 shadow-sm shadow-slate-200/20 backdrop-blur-2xl dark:border-slate-700/40 dark:bg-slate-950/80 dark:shadow-none"
        aria-label="Application navigation"
      >
        <div className="flex h-14 items-center gap-2 px-3 sm:px-4">

          {/* ── LEFT ZONE ─────────────────────────────── */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Sidebar toggle */}
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Toggle sidebar"
              className="grid h-8 w-8 place-items-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Logo */}
            <div className="flex items-center gap-2.5">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 text-white shadow-md shadow-teal-600/20 dark:from-teal-400 dark:to-teal-600 dark:text-slate-950 shrink-0">
                <Sparkle className="h-4 w-4" />
              </div>
              {/* Workspace breadcrumb — hidden on mobile */}
              <div className="hidden sm:block">
                <WorkspaceBreadcrumb />
              </div>
            </div>
          </div>

          {/* ── CENTER ZONE: Primary Nav Pills ─────────── */}
          {/* Desktop: show all 4 primary items */}
          <nav
            className="hidden lg:flex flex-1 justify-center items-center gap-1"
            aria-label="Primary navigation"
          >
            {primaryNavItems.map((item) => {
              const active = isPrimaryActive(item);
              return (
                <NavPill
                  key={item.key}
                  active={active}
                  label={"shortLabel" in item && item.shortLabel ? item.shortLabel : item.label}
                  icon={item.icon}
                  href={"href" in item ? item.href : undefined}
                  onClick={"actionKey" in item || "panelKey" in item ? () => handlePrimaryClick(item) : undefined}
                  ariaLabel={item.label}
                />
              );
            })}
            <NavMoreMenu
              userRole={!demoMode && user && isAdminUser(user) ? "admin" : (user?.role || "user")}
              activePanel={activePanel}
              cartItemCount={cartItemCount}
              onTogglePanel={onTogglePanel}
              onNewChat={onNewChat}
              onOpenCommandBar={onOpenCommandBar}
            />
          </nav>

          {/* Tablet: Show fewer items */}
          <nav
            className="hidden md:flex lg:hidden flex-1 justify-center items-center gap-1"
            aria-label="Primary navigation tablet"
          >
            {primaryNavItems.slice(0, 2).map((item) => {
              const active = isPrimaryActive(item);
              return (
                <NavPill
                  key={item.key}
                  active={active}
                  label={"shortLabel" in item && item.shortLabel ? item.shortLabel : item.label}
                  icon={item.icon}
                  href={"href" in item ? item.href : undefined}
                  onClick={"actionKey" in item || "panelKey" in item ? () => handlePrimaryClick(item) : undefined}
                  ariaLabel={item.label}
                />
              );
            })}
            <NavMoreMenu
              userRole={!demoMode && user && isAdminUser(user) ? "admin" : (user?.role || "user")}
              activePanel={activePanel}
              cartItemCount={cartItemCount}
              onTogglePanel={onTogglePanel}
              onNewChat={onNewChat}
              onOpenCommandBar={onOpenCommandBar}
            />
          </nav>

          {/* Spacer on mobile */}
          <div className="flex-1 md:hidden" />

          {/* ── RIGHT ZONE ────────────────────────────── */}
          <div className="flex items-center gap-1 shrink-0">
            {/* Generate Report CTA — desktop only, context-aware */}
            {hasSkinAnalysis && onGenerateReport && (
              <button
                type="button"
                onClick={onGenerateReport}
                className="hidden xl:inline-flex h-8 items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50/80 px-3 text-xs font-semibold text-teal-800 hover:bg-teal-100 dark:border-teal-900/60 dark:bg-teal-950/50 dark:text-teal-200 dark:hover:bg-teal-950/80 transition-all"
              >
                <FileText className="h-3.5 w-3.5" />
                Generate Report
              </button>
            )}

            {/* Cmd+K Search button */}
            {onOpenCommandBar && (
              <button
                type="button"
                onClick={onOpenCommandBar}
                aria-label="Open command bar (Cmd+K)"
                title="Search (⌘K)"
                className="hidden sm:grid h-8 w-8 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
              >
                <Search className="h-4 w-4" />
              </button>
            )}

            {/* Cart Button */}
            <button
              type="button"
              onClick={() => onTogglePanel("cart")}
              aria-label="Open cart"
              title="Shopping Cart"
              className="relative grid h-8 w-8 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
            >
              <ShoppingCart className="h-4 w-4" />
              {cartItemCount > 0 && (
                <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-teal-600 px-1 text-[8px] font-bold text-white dark:bg-teal-400 dark:text-slate-950">
                  {cartItemCount > 9 ? "9+" : cartItemCount}
                </span>
              )}
            </button>

            {/* Notification Bell */}
            <NotificationBell
              unreadCount={unreadNotificationsCount}
              onClick={() => onTogglePanel("notifications")}
            />

            {/* User Menu (avatar + dropdown with theme/language/logout) */}
            <UserMenu
              user={user}
              demoMode={demoMode}
              theme={theme}
              onToggleTheme={onToggleTheme}
              onTogglePanel={onTogglePanel}
              onLogout={onLogout}
            />
          </div>
        </div>
      </header>

      {/* ── Mobile Bottom Dock ───────────────────────────────────── */}
      <MobileBottomDock
        activePanel={activePanel}
        moreOpen={mobileMoreOpen}
        onNewChat={onNewChat}
        onTogglePanel={onTogglePanel}
        onOpenMore={() => setMobileMoreOpen((open) => !open)}
        cartItemCount={cartItemCount}
        unreadNotificationsCount={unreadNotificationsCount}
      />
      <MobileMoreSheet
        open={mobileMoreOpen}
        userRole={!demoMode && user && isAdminUser(user) ? "admin" : (user?.role || "user")}
        activePanel={activePanel}
        cartItemCount={cartItemCount}
        unreadNotificationsCount={unreadNotificationsCount}
        onClose={() => setMobileMoreOpen(false)}
        onTogglePanel={onTogglePanel}
        onNewChat={onNewChat}
        onOpenCommandBar={onOpenCommandBar}
      />
    </>
  );
}
