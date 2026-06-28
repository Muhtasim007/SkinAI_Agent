"use client";

import * as React from "react";
import { Check, AlertTriangle, AlertCircle } from "lucide-react";
import { FaceGatekeeperV2Result } from "./ImageQualityBadge";

export function ImageQualityChecklist({ result }: { result: FaceGatekeeperV2Result }) {
  const { face, quality } = result;

  const faceDetected = face.faceDetected;
  const singleFace = face.singleFace;
  const resolutionOk = !quality.failReasons.some(r => r.includes("resolution")) && !quality.warnings.some(r => r.includes("resolution"));
  const resolutionWarning = quality.warnings.some(r => r.includes("resolution"));
  const lightingOk = !quality.failReasons.some(r => r.includes("dark")) && !quality.warnings.some(r => r.includes("bright") || r.includes("lighting") || r.includes("lighting"));
  const lightingWarning = quality.warnings.some(r => r.includes("bright") || r.includes("lighting") || r.includes("lighting"));
  const sharpnessOk = !quality.failReasons.some(r => r.includes("blur")) && !quality.warnings.some(r => r.includes("blur"));
  const sharpnessWarning = quality.warnings.some(r => r.includes("blur"));

  return (
    <div className="mt-2 space-y-1.5 text-xs">
      <div className="font-semibold text-slate-800 dark:text-slate-200">Input validity checklist:</div>
      <div className="grid gap-1.5 sm:grid-cols-2">
        <Item label="Face detected" status={faceDetected ? "PASS" : "FAIL"} />
        <Item label="Single face" status={faceDetected ? (singleFace ? "PASS" : "FAIL") : "FAIL"} />
        <Item label="Resolution acceptable" status={resolutionOk ? "PASS" : (resolutionWarning ? "WARNING" : "FAIL")} />
        <Item label="Lighting acceptable" status={lightingOk ? "PASS" : (lightingWarning ? "WARNING" : "FAIL")} />
        <Item label="Sharpness acceptable" status={sharpnessOk ? "PASS" : (sharpnessWarning ? "WARNING" : "FAIL")} />
      </div>
    </div>
  );
}

function Item({ label, status }: { label: string; status: "PASS" | "WARNING" | "FAIL" }) {
  if (status === "PASS") {
    return (
      <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
        <Check className="h-3.5 w-3.5 shrink-0" />
        <span>{label}</span>
      </div>
    );
  }
  if (status === "WARNING") {
    return (
      <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-medium">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        <span>{label}</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400 font-medium">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{label}</span>
    </div>
  );
}
