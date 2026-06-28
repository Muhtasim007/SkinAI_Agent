"use client";

import * as React from "react";
import { X, Calendar, Clock, Sun, ShieldAlert, FileCheck, Info, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getNotifications, markNotificationRead, dismissNotification, type ApiRecord } from "@/lib/backend";
import { ReminderSettings } from "./ReminderSettings";
import { toast } from "sonner";

interface NotificationCenterProps {
  onClose: () => void;
  onRefreshCount?: (count: number) => void;
}

export function NotificationCenter({ onClose, onRefreshCount }: NotificationCenterProps) {
  const [notifications, setNotifications] = React.useState<ApiRecord[]>([]);
  const [activeTab, setActiveTab] = React.useState<"notifications" | "settings">("notifications");
  const [loading, setLoading] = React.useState(true);

  const loadNotifications = React.useCallback(async () => {
    try {
      const res = await getNotifications();
      if (res.ok) {
        setNotifications(res.notifications || []);
        const unread = (res.notifications || []).filter((n) => n.status === "unread").length;
        onRefreshCount?.(unread);
      }
    } catch (err) {
      console.error("Failed to load notifications", err);
    } finally {
      setLoading(false);
    }
  }, [onRefreshCount]);

  React.useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id: string) => {
    try {
      const res = await markNotificationRead(id);
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => (String(n.id) === id ? { ...n, status: "read" } : n))
        );
        // Recalculate unread
        const unread = notifications
          .map((n) => (String(n.id) === id ? { ...n, status: "read" } : n))
          .filter((n) => n.status === "unread").length;
        onRefreshCount?.(unread);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDismiss = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Stop trigger read navigation click
    try {
      const res = await dismissNotification(id);
      if (res.ok) {
        setNotifications((prev) => prev.filter((n) => String(n.id) !== id));
        const unread = notifications
          .filter((n) => String(n.id) !== id)
          .filter((n) => n.status === "unread").length;
        onRefreshCount?.(unread);
        toast.success("Notification cleared.");
      }
    } catch (err) {
      toast.error("Failed to dismiss notification.");
    }
  };

  const getIcon = (type?: string) => {
    switch (type) {
      case "routine":
        return <Clock className="h-4 w-4 text-indigo-500" />;
      case "patch_test":
        return <ShieldAlert className="h-4 w-4 text-red-500" />;
      case "sunscreen":
        return <Sun className="h-4 w-4 text-amber-500" />;
      case "feedback":
        return <FileCheck className="h-4 w-4 text-emerald-500" />;
      default:
        return <Info className="h-4 w-4 text-slate-500" />;
    }
  };

  return (
    <div className="flex h-full flex-col bg-white dark:bg-slate-950">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 p-4 shrink-0">
        <h2 className="text-sm font-semibold">Reminder & Notifications</h2>
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="rounded-full h-8 w-8 text-slate-400"
        >
          <X className="h-4 w-4" />
        </Button>
      </header>

      {/* Tabs */}
      <div className="flex border-b border-slate-100 dark:border-slate-800 shrink-0 p-2 gap-1 bg-slate-50/50 dark:bg-slate-900/50">
        <button
          onClick={() => setActiveTab("notifications")}
          className={`flex-1 rounded-xl py-1.5 text-xs font-semibold transition ${
            activeTab === "notifications"
              ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          Inbox ({notifications.filter((n) => n.status === "unread").length})
        </button>
        <button
          onClick={() => setActiveTab("settings")}
          className={`flex-1 rounded-xl py-1.5 text-xs font-semibold transition ${
            activeTab === "settings"
              ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-slate-100"
              : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
          }`}
        >
          Reminder Settings
        </button>
      </div>

      {/* Workspace */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === "notifications" ? (
          loading ? (
            <div className="py-8 text-center text-xs text-slate-400">Loading notifications...</div>
          ) : notifications.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400 italic">No new notifications.</div>
          ) : (
            <div className="space-y-2.5">
              {notifications.map((n) => {
                const id = String(n.id);
                const isUnread = n.status === "unread";

                return (
                  <div
                    key={id}
                    onClick={() => isUnread && handleMarkRead(id)}
                    className={`group relative rounded-2xl border p-3.5 flex gap-3 cursor-pointer transition duration-200 ${
                      isUnread
                        ? "border-teal-200 bg-teal-50/20 dark:border-teal-900/40 dark:bg-teal-950/10"
                        : "border-slate-200 bg-white hover:bg-slate-50/50 dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-900/30"
                    }`}
                  >
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-slate-100 dark:bg-slate-900">
                      {getIcon(n.type as string)}
                    </div>
                    <div className="flex-1 min-w-0 pr-6">
                      <div className="flex items-center gap-1.5">
                        <h4 className={`text-xs font-bold truncate ${isUnread ? "text-slate-900 dark:text-slate-50" : "text-slate-700 dark:text-slate-350"}`}>
                          {String(n.title)}
                        </h4>
                        {isUnread && (
                          <span className="h-1.5 w-1.5 rounded-full bg-teal-600 dark:bg-teal-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5 whitespace-pre-line">
                        {String(n.body)}
                      </p>
                      <span className="text-[9px] text-slate-400 dark:text-slate-500 font-mono block mt-2">
                        {new Date(String(n.createdAt)).toLocaleString()}
                      </span>
                    </div>

                    {/* Action buttons */}
                    <div className="absolute right-3.5 top-3.5 flex gap-1 items-center">
                      <button
                        onClick={(e) => handleDismiss(id, e)}
                        className="rounded-full p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-900 hover:text-slate-650 transition"
                        title="Dismiss notification"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <ReminderSettings />
        )}
      </div>
    </div>
  );
}
