"use client";

import * as React from "react";
import { Clock, Check, BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getReminders, updateReminder, type ApiRecord } from "@/lib/backend";
import { toast } from "sonner";

export function ReminderSettings() {
  const [reminders, setReminders] = React.useState<ApiRecord[]>([]);
  const [loading, setLoading] = React.useState(true);

  const loadReminders = React.useCallback(async () => {
    try {
      const res = await getReminders();
      if (res.ok) {
        setReminders(res.reminders || []);
      }
    } catch (err) {
      console.error("Failed to load reminders", err);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadReminders();
  }, [loadReminders]);

  const handleToggle = async (id: string, currentEnabled: boolean) => {
    try {
      const res = await updateReminder(id, { enabled: !currentEnabled });
      if (res.ok) {
        setReminders((prev) =>
          prev.map((r) => (String(r.id) === id ? { ...r, enabled: !currentEnabled } : r))
        );
        toast.success(`Reminder ${!currentEnabled ? "enabled" : "disabled"}.`);
      }
    } catch (err) {
      toast.error("Failed to update reminder settings.");
    }
  };

  const handleTimeChange = async (id: string, time: string) => {
    try {
      const res = await updateReminder(id, { timeOfDay: time });
      if (res.ok) {
        setReminders((prev) =>
          prev.map((r) => (String(r.id) === id ? { ...r, timeOfDay: time } : r))
        );
        toast.success("Reminder time updated.");
      }
    } catch (err) {
      toast.error("Failed to update reminder time.");
    }
  };

  if (loading) {
    return (
      <div className="py-8 text-center text-xs text-slate-400">
        Loading reminder settings...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-900/30">
        <div className="flex gap-2 items-start text-xs text-slate-500">
          <BellRing className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400 mt-0.5" />
          <p>
            Reminders send in-app notifications according to your preferred scheduled hours. Configure alerts to maintain consistency in your skincare checklists.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {reminders.map((reminder) => {
          const id = String(reminder.id);
          const enabled = Boolean(reminder.enabled);
          const typeLabel = String(reminder.type).replace(/_/g, " ");

          return (
            <div
              key={id}
              className={`rounded-2xl border p-4 flex flex-col gap-3 transition-colors ${
                enabled
                  ? "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950"
                  : "border-slate-200/50 bg-slate-50/30 dark:border-slate-850 dark:bg-slate-950/20"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-850 dark:text-slate-150 capitalize">
                    {typeLabel}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {String(reminder.message)}
                  </p>
                </div>

                {/* Toggle button */}
                <button
                  type="button"
                  onClick={() => handleToggle(id, enabled)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-teal-500/20 ${
                    enabled ? "bg-teal-600 dark:bg-teal-400" : "bg-slate-200 dark:bg-slate-800"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      enabled ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {enabled && (
                <div className="flex items-center gap-2 border-t border-slate-100 dark:border-slate-900 pt-2.5">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  <span className="text-[11px] text-slate-500">Reminder Time:</span>
                  <input
                    type="time"
                    value={String(reminder.timeOfDay || "08:00")}
                    onChange={(e) => handleTimeChange(id, e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-0.5 text-xs outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-800 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-mono"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
