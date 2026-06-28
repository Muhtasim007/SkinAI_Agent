"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, Calendar as CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  getActiveRoutine,
  getRoutineLogs,
  logRoutineStep,
  type ApiRecord,
} from "@/lib/backend";
import { RoutineChecklist } from "./RoutineChecklist";
import { RoutineCalendar } from "./RoutineCalendar";
import { RoutineAdherenceCard } from "./RoutineAdherenceCard";
import { RoutineNoteForm } from "./RoutineNoteForm";
import { FeedbackWidget } from "../feedback/FeedbackWidget";

export function RoutineTracker() {
  const [routine, setRoutine] = React.useState<ApiRecord | null>(null);
  const [logs, setLogs] = React.useState<ApiRecord[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [selectedDate, setSelectedDate] = React.useState(() => {
    return new Date().toISOString().split("T")[0]; // YYYY-MM-DD
  });

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const routineRes = await getActiveRoutine();
      if (routineRes.ok && routineRes.routine) {
        setRoutine(routineRes.routine);
        const logsRes = await getRoutineLogs(String(routineRes.routine.id));
        if (logsRes.ok) {
          setLogs(logsRes.logs || []);
        }
      } else {
        setRoutine(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const activeLogForSelectedDate = React.useMemo(() => {
    return logs.find((l) => String(l.date) === selectedDate) || null;
  }, [logs, selectedDate]);

  const handleToggleStep = async (timeOfDay: "morning" | "evening", stepId: string) => {
    if (!routine) return;
    try {
      const currentLog = activeLogForSelectedDate;
      const morningStepIds = [...(((currentLog as any)?.morningCompletedStepIds || []) as string[])];
      const eveningStepIds = [...(((currentLog as any)?.eveningCompletedStepIds || []) as string[])];

      if (timeOfDay === "morning") {
        const index = morningStepIds.indexOf(stepId);
        if (index === -1) morningStepIds.push(stepId);
        else morningStepIds.splice(index, 1);
      } else {
        const index = eveningStepIds.indexOf(stepId);
        if (index === -1) eveningStepIds.push(stepId);
        else eveningStepIds.splice(index, 1);
      }

      const res = await logRoutineStep(String(routine.id), {
        date: selectedDate,
        morningCompletedStepIds: morningStepIds,
        eveningCompletedStepIds: eveningStepIds,
        irritationNote: currentLog?.irritationNote || "",
        skippedReason: currentLog?.skippedReason || "",
      });

      if (res.ok) {
        setLogs((prev) => {
          const filtered = prev.filter((l) => String(l.date) !== selectedDate);
          return [res.log, ...filtered];
        });
        toast.success("Step tracking updated.");
      }
    } catch (err) {
      toast.error("Failed to update routine progress.");
    }
  };

  const handleSaveNotes = async (input: { irritationNote: string; skippedReason: string }) => {
    if (!routine) return;
    try {
      const currentLog = activeLogForSelectedDate;
      const res = await logRoutineStep(String(routine.id), {
        date: selectedDate,
        morningCompletedStepIds: currentLog?.morningCompletedStepIds || [],
        eveningCompletedStepIds: currentLog?.eveningCompletedStepIds || [],
        irritationNote: input.irritationNote,
        skippedReason: input.skippedReason,
      });

      if (res.ok) {
        setLogs((prev) => {
          const filtered = prev.filter((l) => String(l.date) !== selectedDate);
          return [res.log, ...filtered];
        });
        toast.success("Routine notes saved.");
      }
    } catch (err) {
      toast.error("Failed to save routine notes.");
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 dark:bg-slate-950 text-slate-500">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 animate-spin text-teal-600 dark:text-teal-400" />
          <span className="text-sm font-medium">Loading your skincare routines...</span>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(13,148,136,0.08),transparent_40%),linear-gradient(180deg,#f8fafc,#eef6f5)] p-4 text-slate-950 dark:bg-[radial-gradient(circle_at_top_left,rgba(45,212,191,0.06),transparent_40%),linear-gradient(180deg,#020617,#0f172a)] dark:text-slate-100">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/60 bg-white/80 p-5 shadow-sm backdrop-blur dark:border-slate-800/80 dark:bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-teal-600 text-white shadow-lg shadow-teal-600/25 dark:bg-teal-400 dark:text-slate-950">
              <CalendarIcon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Routine Tracker</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Log morning and evening steps to maintain adherence and document any skin reactions.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/chat">
              <Button variant="outline" size="sm" className="rounded-full">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Chat
              </Button>
            </Link>
            <Button variant="outline" size="icon" onClick={loadData} className="rounded-full" title="Reload tracker">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {error ? (
          <div className="rounded-3xl border border-red-200 bg-red-50/50 p-6 text-center text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-300">
            <p className="text-sm font-medium">{error}</p>
            <Button onClick={loadData} variant="outline" size="sm" className="mt-3 border-red-200 text-red-700 dark:border-red-800 dark:text-red-300 rounded-full">
              Try Again
            </Button>
          </div>
        ) : !routine ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white/50 p-12 text-center dark:border-slate-800 dark:bg-slate-950/30">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No active routine found. Create or select a routine from your skin reports first.
            </p>
            <Link href="/chat">
              <Button className="mt-5 bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950 rounded-full text-xs">
                Go to Chat
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {/* Left/Middle Column (Checklists & Form) */}
            <div className="md:col-span-2 space-y-6">
              {/* Safety banner for HIGH_RISK */}
              {routine.safetyTriage === "HIGH_RISK" && (
                <div className="rounded-2xl border border-red-200/60 bg-red-50/40 p-4 text-xs text-red-800 dark:border-red-900/40 dark:bg-red-950/25 dark:text-red-300">
                  <strong>Consultation-first guidance applies.</strong> Keep the routine simple and avoid targeted active products unless guided by a clinician.
                </div>
              )}

              {/* AM / PM checklist */}
              <section className="rounded-3xl border border-slate-200 bg-white/70 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950/70 space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h2 className="text-sm font-semibold">Daily Skincare Checklist</h2>
                  <input
                    type="date"
                    value={selectedDate}
                    max={new Date().toISOString().split("T")[0]}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-800 dark:bg-slate-950"
                  />
                </div>

                <RoutineChecklist
                  timeOfDay="morning"
                  steps={((routine as any)?.morningSteps as ApiRecord[]) || []}
                  completedStepIds={(((activeLogForSelectedDate as any)?.morningCompletedStepIds || []) as string[])}
                  onToggleStep={(stepId) => handleToggleStep("morning", stepId)}
                />

                <RoutineChecklist
                  timeOfDay="evening"
                  steps={((routine as any)?.eveningSteps as ApiRecord[]) || []}
                  completedStepIds={(((activeLogForSelectedDate as any)?.eveningCompletedStepIds || []) as string[])}
                  onToggleStep={(stepId) => handleToggleStep("evening", stepId)}
                />
              </section>

              {/* Note / Irritation logging form */}
              <RoutineNoteForm
                log={activeLogForSelectedDate}
                onSave={handleSaveNotes}
              />

              {/* Feedback Loop */}
              <FeedbackWidget
                targetType="routine"
                targetId={String(routine.id)}
              />
            </div>

            {/* Right Column (Adherence Stats & Calendar) */}
            <div className="space-y-6">
              {/* Adherence Card */}
              <RoutineAdherenceCard logs={logs} routine={routine} />

              {/* 7-day adherence Calendar */}
              <RoutineCalendar logs={logs} />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
