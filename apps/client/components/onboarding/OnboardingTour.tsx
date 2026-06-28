"use client";

import * as React from "react";
import { Sparkles, ArrowRight, ArrowLeft, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

const TOUR_STEPS = [
  {
    target: "camera-btn",
    title: "Live Camera & Quality Check",
    description: "Use the live camera modal to run real-time luminosity and alignment validation checks. Discards raw photos immediately after analysis.",
  },
  {
    target: "toggle-mode",
    title: "Patient / Expert View Switcher",
    description: "Switch between clean, layperson descriptions (Patient View) and high-density parameters, citation indexes, and grading tables (Expert View).",
  },
  {
    target: "routine-tracker",
    title: "Skincare Routine & Sunscreen Tracker",
    description: "Plan morning/evening application cycles, check SPF levels, and configure in-app reminders to maintain consistency.",
  },
  {
    target: "compare-reports",
    title: "Report Compare & Caches",
    description: "Select two historical reports to view side-by-side differences. Enable comparative cache consent in the Privacy Center to view visual face comparisons.",
  },
];

export function OnboardingTour() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [currentStep, setCurrentStep] = React.useState(0);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const dismissed = localStorage.getItem("skinagent.onboardingDismissed");
      if (!dismissed) {
        // Wait a brief moment before showing the tour to let layout settle
        const timer = setTimeout(() => setIsOpen(true), 1500);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem("skinagent.onboardingDismissed", "true");
    setIsOpen(false);
  };

  const handleNext = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleDismiss();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  if (!isOpen) return null;

  const step = TOUR_STEPS[currentStep];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm dark:bg-black/70">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-950/95 space-y-4 animate-in fade-in zoom-in-95 duration-200">
        <header className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-850">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-teal-50 p-2 text-teal-650 dark:bg-teal-950 dark:text-teal-400">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-black tracking-tight">Onboarding Guided Tour</h2>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">
                Step {currentStep + 1} of {TOUR_STEPS.length}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-2 py-1">
          <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
            {step.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {step.description}
          </p>
        </div>

        {/* Step indicator bubbles */}
        <div className="flex items-center gap-1.5 justify-start py-1">
          {TOUR_STEPS.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all ${
                idx === currentStep ? "w-6 bg-teal-600 dark:bg-teal-400" : "w-1.5 bg-slate-200 dark:bg-slate-800"
              }`}
            />
          ))}
        </div>

        <footer className="flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-850">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDismiss}
            className="text-xs rounded-full text-slate-400 hover:text-slate-650"
          >
            Skip Tour
          </Button>
          <div className="flex gap-1.5">
            {currentStep > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleBack}
                className="text-xs rounded-full h-8"
              >
                <ArrowLeft className="mr-1 h-3.5 w-3.5" />
                Back
              </Button>
            )}
            <Button
              variant="default"
              size="sm"
              onClick={handleNext}
              className="text-xs rounded-full h-8 bg-teal-650 hover:bg-teal-700 text-white"
            >
              {currentStep === TOUR_STEPS.length - 1 ? (
                <>
                  <Check className="mr-1 h-3.5 w-3.5" />
                  Finish
                </>
              ) : (
                <>
                  Next
                  <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </>
              )}
            </Button>
          </div>
        </footer>
      </div>
    </div>
  );
}
