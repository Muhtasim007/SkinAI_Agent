"use client";

import * as React from "react";
import { AlertCircle } from "lucide-react";

export function CameraQualityOverlay({
  warnings,
}: {
  warnings: string[];
}) {
  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4">
      {/* Top Warning Banner if there are active warnings */}
      <div className="w-full flex flex-col gap-1.5 z-10">
        {warnings.map((warning, idx) => (
          <div
            key={idx}
            className="flex items-center gap-1.5 self-center rounded-full bg-amber-500/90 dark:bg-amber-400/90 text-white dark:text-slate-950 px-3.5 py-1 text-[11px] font-bold shadow-lg backdrop-blur animate-pulse"
          >
            <AlertCircle className="h-3.5 w-3.5" />
            <span>{warning}</span>
          </div>
        ))}
      </div>

      {/* SVG Face Oval Guideline Overlay */}
      <div className="absolute inset-0 z-0">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <mask id="face-mask">
              {/* Entire screen white (opaque) */}
              <rect width="100%" height="100%" fill="white" />
              {/* Ellipse cutout (transparent mask) */}
              <ellipse cx="50%" cy="50%" rx="35%" ry="40%" fill="black" />
            </mask>
          </defs>
          {/* Semi-transparent dark overlay covering outside of mask */}
          <rect
            width="100%"
            height="100%"
            fill="currentColor"
            className="text-slate-950/60"
            mask="url(#face-mask)"
          />
          {/* Styled outline border for the cutout ellipse */}
          <ellipse
            cx="50%"
            cy="50%"
            rx="35%"
            ry="40%"
            fill="none"
            stroke="rgba(45,212,191,0.8)"
            strokeWidth="3"
            strokeDasharray="8 6"
            className="text-teal-400 dark:text-teal-300"
          />
        </svg>
      </div>

      {/* Helper Guidance indicator text at the bottom */}
      <div className="w-full text-center z-10 mt-auto">
        <span className="inline-block rounded-lg bg-slate-900/80 dark:bg-slate-950/80 px-3 py-1.5 text-[10px] font-semibold tracking-wide text-teal-300 dark:text-teal-400 backdrop-blur shadow-sm">
          Position your face within the dashed oval
        </span>
      </div>
    </div>
  );
}
