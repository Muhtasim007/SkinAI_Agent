"use client";

import * as React from "react";
import { CheckSquare, Square, CheckCircle, GraduationCap, X, ChevronUp, ChevronDown } from "lucide-react";

interface OnboardingChecklistProps {
  hasSkinAnalysis: boolean;
  reportsCount: number;
}

export function OnboardingChecklist({ hasSkinAnalysis, reportsCount }: OnboardingChecklistProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [hasToggledView, setHasToggledView] = React.useState(false);
  const [hasVisitedCompare, setHasVisitedCompare] = React.useState(false);
  const [dismissed, setDismissed] = React.useState(false);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      setDismissed(localStorage.getItem("skinagent.appGuideChecklist.dismissed") === "true");
    }
  }, []);

  function dismissGuide() {
    localStorage.setItem("skinagent.appGuideChecklist.dismissed", "true");
    setDismissed(true);
  }

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const viewMode = localStorage.getItem("skinagent.analysisViewMode");
      if (viewMode) setHasToggledView(true);

      const handleToggleEvent = () => setHasToggledView(true);
      window.addEventListener("skinagent-viewmode-change", handleToggleEvent);

      // Check if they visited compare report
      if (window.location.pathname === "/reports/compare") {
        localStorage.setItem("skinagent.visitedCompare", "true");
        setHasVisitedCompare(true);
      } else {
        const visited = localStorage.getItem("skinagent.visitedCompare");
        if (visited) setHasVisitedCompare(true);
      }

      return () => {
        window.removeEventListener("skinagent-viewmode-change", handleToggleEvent);
      };
    }
  }, []);

  if (dismissed) return null;

  const checklistItems = [
    {
      id: "scan",
      label: "Complete Face Quality Check & Scan",
      completed: hasSkinAnalysis,
      desc: "Upload a photo or use live camera capture to check your skin parameters.",
    },
    {
      id: "toggle",
      label: "Toggle Patient / Expert View Mode",
      completed: hasToggledView,
      desc: "Toggle between layperson (Patient) and dense data (Expert) views on reports or AI responses.",
    },
    {
      id: "report",
      label: "Generate Skincare Decision-Support Report",
      completed: reportsCount > 0,
      desc: "Compile your estimations, recommended ingredients, and products into a report.",
    },
    {
      id: "compare",
      label: "Compare Multiple Reports Side-by-Side",
      completed: hasVisitedCompare,
      desc: "Visit the compare page to review parameter drift across different scans.",
    },
  ];

  const completedCount = checklistItems.filter((i) => i.completed).length;
  const isFinished = completedCount === checklistItems.length;

  return (
    <div className="fixed bottom-6 right-6 z-40 max-w-sm w-full">
      {isOpen ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-950/95 space-y-3.5 transition-all duration-300">
          <header className="flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-slate-850">
            <div className="flex items-center gap-1.5 text-teal-650 dark:text-teal-400">
              <GraduationCap className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-wider">Features Checklist</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-slate-400">
                {completedCount}/{checklistItems.length} Done
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
                title="Collapse"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={dismissGuide}
                className="rounded-full p-0.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-red-550"
                aria-label="Dismiss app guide checklist"
                title="Dismiss checklist permanently"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          <div className="space-y-3">
            {checklistItems.map((item) => (
              <div key={item.id} className="flex gap-2.5 items-start">
                <div className="mt-0.5 shrink-0">
                  {item.completed ? (
                    <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Square className="h-4 w-4 text-slate-300 dark:text-slate-700" />
                  )}
                </div>
                <div>
                  <h4 className={`text-xs font-semibold ${item.completed ? "line-through text-slate-400" : "text-slate-800 dark:text-slate-200"}`}>
                    {item.label}
                  </h4>
                  <p className="text-[10px] text-slate-450 dark:text-slate-500 leading-relaxed mt-0.5">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {isFinished && (
            <div className="rounded-xl bg-emerald-50/50 p-2.5 border border-emerald-100 text-center dark:bg-emerald-950/20 dark:border-emerald-900/30 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
              🎉 Congratulations! All features explored.
            </div>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="flex items-center gap-2 rounded-full border border-teal-200 bg-teal-600 px-4.5 py-2.5 text-xs font-bold text-white shadow-lg hover:bg-teal-700 dark:border-teal-900 dark:bg-teal-400 dark:text-slate-950 transition-all hover:scale-105 duration-300"
          >
            <GraduationCap className="h-4 w-4" />
            <span>App Guide Checklist</span>
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-extrabold dark:bg-black/20">
              {completedCount}/{checklistItems.length}
            </span>
            <ChevronUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={dismissGuide}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 hover:bg-slate-50 hover:text-slate-650 shadow-md dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-900"
            aria-label="Dismiss app guide checklist"
            title="Dismiss checklist permanently"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
