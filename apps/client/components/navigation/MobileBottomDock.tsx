"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  MessageSquare,
  FileText,
  Sparkles,
  Calendar,
  MoreHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";

type ChatPanelKey = "cart" | "reports" | "orders" | "grounding" | "preferences" | "notifications";

interface MobileBottomDockProps {
  activePanel: ChatPanelKey | null;
  moreOpen: boolean;
  onNewChat: () => void;
  onTogglePanel: (panel: ChatPanelKey) => void;
  onOpenMore: () => void;
  cartItemCount?: number;
  unreadNotificationsCount?: number;
}

interface DockItem {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href?: string;
  panelKey?: ChatPanelKey;
  actionKey?: "newChat" | "more";
  badge?: number;
}

export function MobileBottomDock({
  activePanel,
  moreOpen,
  onNewChat,
  onTogglePanel,
  onOpenMore,
  cartItemCount = 0,
  unreadNotificationsCount = 0,
}: MobileBottomDockProps) {
  const pathname = usePathname();

  const dockItems: DockItem[] = [
    {
      key: "chat",
      label: "Chat",
      icon: MessageSquare,
      actionKey: "newChat",
    },
    {
      key: "reports",
      label: "Reports",
      icon: FileText,
      panelKey: "reports",
    },
    {
      key: "journey",
      label: "Journey",
      icon: Sparkles,
      href: "/skin-journey",
    },
    {
      key: "routine",
      label: "Routine",
      icon: Calendar,
      href: "/routine",
    },
    {
      key: "more",
      label: "More",
      icon: MoreHorizontal,
      actionKey: "more",
    },
  ];

  const isItemActive = (item: DockItem): boolean => {
    if (item.actionKey === "more") return moreOpen;
    if (item.href) return pathname === item.href || pathname.startsWith(item.href);
    if (item.panelKey) return activePanel === item.panelKey;
    return false;
  };

  const handleItemClick = (item: DockItem) => {
    if (item.actionKey === "newChat") {
      onNewChat();
      return;
    }
    if (item.actionKey === "more") {
      onOpenMore();
      return;
    }
    if (item.panelKey) {
      onTogglePanel(item.panelKey);
    }
  };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200/80 bg-white/90 backdrop-blur-2xl dark:border-slate-800/80 dark:bg-slate-950/90 md:hidden"
      aria-label="Mobile navigation dock"
    >
      <div className="flex h-16 items-stretch">
        {dockItems.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item);
          const badge = item.key === "more" ? unreadNotificationsCount + cartItemCount : 0;

          const itemClass = cn(
            "relative flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium transition-all duration-200 select-none",
            active
              ? "text-teal-600 dark:text-teal-400"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          );

          const iconClass = cn(
            "h-5 w-5 transition-all duration-200",
            active ? "scale-110" : "group-hover:scale-105"
          );

          const content = (
            <>
              {active && (
                <span className="absolute inset-x-3 top-0 h-0.5 rounded-b-full bg-teal-500 dark:bg-teal-400" />
              )}
              <span className="relative">
                <Icon className={iconClass} />
                {badge > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-teal-600 text-[8px] font-bold text-white dark:bg-teal-400 dark:text-slate-950">
                    {badge > 9 ? "9+" : badge}
                  </span>
                )}
              </span>
              <span>{item.label}</span>
            </>
          );

          if (item.href) {
            return (
              <Link
                key={item.key}
                href={item.href}
                className={cn(itemClass, "group")}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
              >
                {content}
              </Link>
            );
          }

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleItemClick(item)}
              className={cn(itemClass, "group")}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
            >
              {content}
            </button>
          );
        })}
      </div>
      {/* Safe area for devices with home indicator */}
      <div className="h-safe-area-inset-bottom" />
    </nav>
  );
}
