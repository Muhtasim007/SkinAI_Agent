"use client";

import * as React from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeedbackWidget } from "./FeedbackWidget";

export function FeedbackModal({
  isOpen,
  onClose,
  targetType,
  targetId,
  reportId,
  productId,
}: {
  isOpen: boolean;
  onClose: () => void;
  targetType: "report" | "recommendation" | "product" | "evidence" | "routine";
  targetId?: string;
  reportId?: string;
  productId?: string;
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm dark:bg-slate-950/80">
      <div className="flex flex-col rounded-3xl border border-slate-200 bg-white/95 p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900/95 max-w-sm w-full relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="pt-2">
          <FeedbackWidget
            targetType={targetType}
            targetId={targetId}
            reportId={reportId}
            productId={productId}
          />
        </div>
      </div>
    </div>
  );
}
