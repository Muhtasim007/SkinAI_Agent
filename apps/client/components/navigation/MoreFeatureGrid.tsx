"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bell,
  BookOpen,
  Database,
  FileText,
  HeartHandshake,
  MessageSquarePlus,
  Package,
  Scale,
  Search,
  Shield,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  User,
  CalendarCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

type ChatPanelKey = "cart" | "reports" | "orders" | "grounding" | "preferences" | "notifications";
type UserRole = "user" | "admin" | "researcher" | string;

type MoreFeature = {
  key: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  href?: string;
  panelKey?: ChatPanelKey;
  action?: "newChat" | "commandBar";
  badge?: number;
  roles?: Array<"admin" | "researcher">;
};

export function MoreFeatureGrid({
  userRole,
  activePanel,
  cartItemCount = 0,
  unreadNotificationsCount = 0,
  onTogglePanel,
  onNewChat,
  onOpenCommandBar,
  onSelect,
}: {
  userRole?: UserRole;
  activePanel: ChatPanelKey | null;
  cartItemCount?: number;
  unreadNotificationsCount?: number;
  onTogglePanel: (panel: ChatPanelKey) => void;
  onNewChat: () => void;
  onOpenCommandBar?: () => void;
  onSelect?: () => void;
}) {
  const pathname = usePathname();

  const features: MoreFeature[] = [
    {
      key: "new-chat",
      label: "New Chat",
      description: "Start fresh",
      icon: MessageSquarePlus,
      action: "newChat",
    },
    {
      key: "cart",
      label: "Cart",
      description: "Review items",
      icon: ShoppingCart,
      panelKey: "cart",
      badge: cartItemCount,
    },
    {
      key: "reports",
      label: "Reports",
      description: "Saved reports",
      icon: FileText,
      panelKey: "reports",
    },
    {
      key: "orders",
      label: "Orders",
      description: "Track orders",
      icon: Package,
      panelKey: "orders",
    },
    {
      key: "journey",
      label: "Journey",
      description: "Skin trends",
      icon: Sparkles,
      href: "/skin-journey",
    },
    {
      key: "routine",
      label: "Routine",
      description: "Daily log",
      icon: CalendarCheck,
      href: "/routine",
    },
    {
      key: "compare",
      label: "Compare",
      description: "Compare reports",
      icon: Scale,
      href: "/reports/compare",
    },
    {
      key: "evidence",
      label: "Evidence",
      description: "Ingredient notes",
      icon: BookOpen,
      href: "/ingredient-notes",
    },
    {
      key: "preferences",
      label: "Preferences",
      description: "Personalize",
      icon: SlidersHorizontal,
      panelKey: "preferences",
    },
    {
      key: "privacy",
      label: "Privacy Center",
      description: "Storage controls",
      icon: Shield,
      href: "/privacy-center",
    },
    {
      key: "notifications",
      label: "Notifications",
      description: "Reminders",
      icon: Bell,
      panelKey: "notifications",
      badge: unreadNotificationsCount,
    },
    {
      key: "search",
      label: "Search",
      description: "Global search",
      icon: Search,
      href: "/search",
    },
    {
      key: "account",
      label: "Account",
      description: "Profile settings",
      icon: User,
      href: "/account",
    },
    {
      key: "agent-ops",
      label: "AgentOps",
      description: "Run metrics",
      icon: Activity,
      href: "/agent-ops",
      roles: ["admin", "researcher"],
    },
    {
      key: "system-health",
      label: "System Health",
      description: "System checks",
      icon: HeartHandshake,
      href: "/admin/system-health",
      roles: ["admin"],
    },
    {
      key: "admin",
      label: "Admin Dashboard",
      description: "Manage system",
      icon: Database,
      href: "/admin",
      roles: ["admin"],
    },
  ];

  const visibleFeatures = features.filter((feature) => {
    if (!feature.roles) return true;
    return Boolean(userRole && feature.roles.includes(userRole as "admin" | "researcher"));
  });

  function isActive(feature: MoreFeature) {
    if (feature.panelKey) return activePanel === feature.panelKey;
    if (feature.href) return pathname === feature.href || pathname.startsWith(`${feature.href}/`);
    return false;
  }

  function handleAction(feature: MoreFeature) {
    if (feature.action === "newChat") onNewChat();
    if (feature.action === "commandBar") onOpenCommandBar?.();
    if (feature.panelKey) onTogglePanel(feature.panelKey);
    onSelect?.();
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {visibleFeatures.map((feature) => {
        const Icon = feature.icon;
        const active = isActive(feature);
        const badge = feature.badge && feature.badge > 0 ? feature.badge : undefined;
        const content = (
          <div className="flex min-w-0 flex-col text-left">
            <div
              className={cn(
                "relative mb-3 grid h-10 w-10 shrink-0 place-items-center rounded-2xl transition",
                active
                  ? "bg-teal-100 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300"
                  : "bg-slate-100 text-slate-500 group-hover:bg-teal-50 group-hover:text-teal-700 dark:bg-slate-800/70 dark:text-slate-400 dark:group-hover:bg-teal-950/40 dark:group-hover:text-teal-300"
              )}
            >
              <Icon className="h-4 w-4" />
              {badge ? (
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-teal-600 px-1 text-[9px] font-bold text-white dark:bg-teal-400 dark:text-slate-950">
                  {badge > 9 ? "9+" : badge}
                </span>
              ) : null}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                {feature.label}
              </div>
              <p
                className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400"
                style={{
                  display: "-webkit-box",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                  overflow: "hidden",
                }}
              >
                {feature.description}
              </p>
            </div>
          </div>
        );

        const className = cn(
          "group min-w-0 overflow-hidden rounded-3xl border p-4 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/50",
          active
            ? "border-teal-200 bg-teal-50/80 dark:border-teal-900/60 dark:bg-teal-950/30"
            : "border-slate-200/70 bg-white/70 hover:border-teal-200 hover:bg-white dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-teal-900/70"
        );

        if (feature.href) {
          return (
            <Link key={feature.key} href={feature.href} onClick={onSelect} className={className}>
              {content}
            </Link>
          );
        }

        return (
          <button
            key={feature.key}
            type="button"
            onClick={() => handleAction(feature)}
            className={className}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}
