"use client";

import * as React from "react";
import { MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import type { ApiRecord } from "@/lib/backend";

export function RoutineNoteForm({
  log,
  onSave,
}: {
  log: ApiRecord | null;
  onSave: (notes: { irritationNote: string; skippedReason: string }) => void;
}) {
  const [irritationNote, setIrritationNote] = React.useState("");
  const [skippedReason, setSkippedReason] = React.useState("");

  React.useEffect(() => {
    queueMicrotask(() => {
      setIrritationNote(String(log?.irritationNote || ""));
      setSkippedReason(String(log?.skippedReason || ""));
    });
  }, [log]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ irritationNote, skippedReason });
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white/70 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 space-y-4">
      <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <MessageSquarePlus className="h-4 w-4 text-teal-600 dark:text-teal-400" />
        <h2 className="text-sm font-semibold">Routine Notes & Irritation Report</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid gap-1">
          <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Irritation or Skin Reactions
          </Label>
          <Input
            value={irritationNote}
            onChange={(e) => setIrritationNote(e.target.value)}
            placeholder="Report any redness, burning, itching, or dryness..."
          />
        </div>

        <div className="grid gap-1">
          <Label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Reason for Skipping Routine
          </Label>
          <Input
            value={skippedReason}
            onChange={(e) => setSkippedReason(e.target.value)}
            placeholder="e.g. Too tired, traveled, forgot products..."
          />
        </div>

        <Button
          type="submit"
          className="bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950 rounded-full text-xs"
        >
          Save Daily Logs
        </Button>
      </form>
    </section>
  );
}
