"use client";

import * as React from "react";
import { Check, AlertCircle } from "lucide-react";

export interface CameraGuidanceMetrics {
  faceDetected: boolean;
  faceCentered: boolean;
  lightingAcceptable: boolean;
  sharpEnough: boolean;
  faceCloseEnough: boolean;
  noHeavyShadows: boolean;
}

export function CameraGuidanceChecklist({ metrics }: { metrics: CameraGuidanceMetrics }) {
  const items = [
    { key: "faceDetected" as const, label: "One face visible" },
    { key: "faceCentered" as const, label: "Face centered" },
    { key: "lightingAcceptable" as const, label: "Lighting acceptable" },
    { key: "sharpEnough" as const, label: "Sharp enough" },
    { key: "faceCloseEnough" as const, label: "Face close enough" },
    { key: "noHeavyShadows" as const, label: "No heavy shadows" },
  ];

  return (
    <div className="bg-white/80 dark:bg-slate-950/80 backdrop-blur rounded-2xl border border-slate-200/60 dark:border-slate-800/80 p-3.5 space-y-2">
      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        Capture Guidance Checklist
      </div>
      <div className="grid grid-cols-2 gap-2">
        {items.map((item) => {
          const ok = metrics[item.key];
          return (
            <div key={item.key} className="flex items-center gap-2 text-xs">
              <div
                className={`grid h-4.5 w-4.5 shrink-0 place-items-center rounded-full border text-white transition duration-200 ${
                  ok
                    ? "bg-teal-500 border-teal-500 dark:bg-teal-400 dark:border-teal-400 text-white"
                    : "border-slate-200 dark:border-slate-800 text-slate-300"
                }`}
              >
                {ok ? (
                  <Check className="h-3 w-3 text-white dark:text-slate-950 font-bold" />
                ) : (
                  <div className="h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-700" />
                )}
              </div>
              <span className={ok ? "text-slate-700 dark:text-slate-300" : "text-slate-400 dark:text-slate-650"}>
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
