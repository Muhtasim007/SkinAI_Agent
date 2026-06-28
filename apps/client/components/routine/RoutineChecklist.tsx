"use client";

import * as React from "react";
import { CheckCircle2, Circle, Sun, Moon } from "lucide-react";
import type { ApiRecord } from "@/lib/backend";

export function RoutineChecklist({
  timeOfDay,
  steps,
  completedStepIds,
  onToggleStep,
}: {
  timeOfDay: "morning" | "evening";
  steps: ApiRecord[];
  completedStepIds: string[];
  onToggleStep: (stepId: string) => void;
}) {
  const sortedSteps = [...steps].sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        {timeOfDay === "morning" ? (
          <Sun className="h-4 w-4 text-amber-500" />
        ) : (
          <Moon className="h-4 w-4 text-indigo-400" />
        )}
        <span>{timeOfDay} Steps</span>
      </div>

      {sortedSteps.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 pl-6 italic">No steps scheduled.</p>
      ) : (
        <div className="grid gap-2">
          {sortedSteps.map((step) => {
            const stepId = String(step.stepId);
            const isCompleted = completedStepIds.includes(stepId);

            return (
              <button
                key={stepId}
                type="button"
                onClick={() => onToggleStep(stepId)}
                className={`flex items-start gap-3 w-full text-left rounded-xl border p-3 text-xs transition duration-200 ${
                  isCompleted
                    ? "border-teal-200 bg-teal-50/30 dark:border-teal-900/40 dark:bg-teal-950/20"
                    : "border-slate-200/60 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/40 dark:hover:bg-slate-900/60"
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {isCompleted ? (
                    <CheckCircle2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  ) : (
                    <Circle className="h-4 w-4 text-slate-300 dark:text-slate-700" />
                  )}
                </div>
                <div className="space-y-1">
                  <div className={`font-semibold ${isCompleted ? "line-through text-slate-400 dark:text-slate-500" : "text-slate-800 dark:text-slate-200"}`}>
                    {String(step.label)}
                  </div>
                  {Boolean(step.productName) && (
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono capitalize">
                      Product: {String(step.productName)} ({String(step.category ?? "skincare")})
                    </div>
                  )}
                  {Boolean(step.instructions) && (
                    <div className="text-[10px] text-slate-400 dark:text-slate-500 leading-relaxed">
                      {String(step.instructions)}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
