"use client";

import * as React from "react";
import { Camera, CameraOff, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CameraPermissionState({
  state,
  onRequest,
}: {
  state: "prompt" | "denied" | "loading";
  onRequest: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center p-8 text-center bg-slate-50 dark:bg-slate-900 rounded-3xl border border-slate-200/60 dark:border-slate-800 space-y-4 max-w-sm mx-auto">
      <div className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400">
        {state === "denied" ? <CameraOff className="h-6 w-6" /> : <Camera className="h-6 w-6" />}
      </div>
      <div className="space-y-1.5">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
          {state === "denied" ? "Camera Access Denied" : "Camera Access Required"}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          {state === "denied"
            ? "Please enable camera permissions in your browser settings to capture your skin analysis photo directly."
            : "We need access to your camera to guide you in taking a high-quality photo for a non-diagnostic visual analysis."}
        </p>
      </div>
      {state === "prompt" && (
        <Button
          onClick={onRequest}
          className="bg-teal-600 hover:bg-teal-700 text-white dark:bg-teal-400 dark:text-slate-950 rounded-full px-6 text-xs"
        >
          Allow Camera Access
        </Button>
      )}
      {state === "loading" && (
        <div className="text-xs text-slate-400 flex items-center gap-1.5 justify-center">
          <span className="h-2 w-2 rounded-full bg-teal-600 animate-ping" />
          Requesting permission...
        </div>
      )}
      <div className="flex items-start gap-1.5 text-[10px] text-amber-700 dark:text-amber-300 bg-amber-50/50 dark:bg-amber-950/15 p-2 rounded-xl">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
        <span className="text-left">
          <strong>Safety Wording:</strong> This capture guide improves image quality for non-diagnostic visual analysis. It does not guarantee result accuracy.
        </span>
      </div>
    </div>
  );
}
