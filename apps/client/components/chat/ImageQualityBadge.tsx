"use client";

import * as React from "react";

export type FaceGatekeeperQualityStatus = "PASS" | "WARNING" | "FAIL";

export type FaceGatekeeperV2Result = {
  accepted: boolean;
  reason?: string;

  face: {
    faceDetected: boolean;
    faceCount: number;
    singleFace: boolean;
    boundingBox?: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    faceSizeRatio?: number;
    centerednessScore?: number;
  };

  quality: {
    status: FaceGatekeeperQualityStatus;
    score: number; // 0 to 100
    blurScore?: number;
    brightnessScore?: number;
    contrastScore?: number;
    resolutionScore?: number;
    faceSizeScore?: number;
    centerednessScore?: number;
    warnings: string[];
    failReasons: string[];
    retakeAdvice: string[];
  };

  privacy: {
    rawImageStored: false;
    base64Stored: false;
    objectUrlStored: false;
    faceCropStored: false;
    localPathStored: false;
  };
};

export function ImageQualityBadge({ status }: { status: FaceGatekeeperQualityStatus }) {
  let bg = "bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-850 dark:text-emerald-300";
  if (status === "WARNING") {
    bg = "bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/40 dark:border-amber-850 dark:text-amber-300";
  } else if (status === "FAIL") {
    bg = "bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-850 dark:text-rose-300";
  }

  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide shadow-sm transition-colors ${bg}`}>
      {status}
    </span>
  );
}
