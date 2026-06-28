"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Activity, Camera, FileText, ImagePlus, Package, ShoppingCart, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type { ChatPanelKey } from "./TopGlassNav";

const promptSections = [
  {
    title: "Analyze",
    prompts: [
      "Analyze my skin and suggest a safe routine.",
      "Recommend safe products based on my uploaded image.",
      "Generate my skin analysis report.",
    ],
  },
  {
    title: "Shopping",
    prompts: [
      "Show my cart.",
      "Add the recommended cleanser to my cart.",
      "Compare the recommended cleanser and moisturizer.",
      "Summarize reviews for this product.",
    ],
  },
  {
    title: "Orders",
    prompts: ["Prepare checkout.", "Track my latest order.", "Show order history."],
  },
  {
    title: "Reports",
    prompts: ["Show my report history.", "Download my latest report PDF.", "Open latest report."],
  },
];

export function QuickActionMenu({
  onClose,
  onPrompt,
  onUpload,
  onStartCamera,
  onGenerateReport,
  onOpenPanel,
  canOpenAgentOps = false,
}: {
  onClose: () => void;
  onPrompt: (prompt: string) => void;
  onUpload: () => void;
  onStartCamera: () => void;
  onGenerateReport: () => void;
  onOpenPanel: (panel: ChatPanelKey) => void;
  canOpenAgentOps?: boolean;
}) {
  return (
    <div className="absolute bottom-16 left-0 z-50 w-[min(25rem,calc(100vw-2rem))] rounded-2xl border border-slate-200/80 bg-white/95 p-2 shadow-2xl shadow-slate-950/15 backdrop-blur-2xl dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mb-1 flex items-center justify-between px-2 py-1">
        <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Quick actions</div>
        <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={onClose} aria-label="Close quick actions">
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
      <div className="grid gap-1">
        <div className="grid grid-cols-2 gap-1">
          <QuickActionButton onClick={onUpload} icon={<ImagePlus className="h-4 w-4" />} label="Upload image" />
          <QuickActionButton onClick={onStartCamera} icon={<Camera className="h-4 w-4" />} label="Take photo" />
        </div>
        <QuickActionButton onClick={onGenerateReport} icon={<FileText className="h-4 w-4" />} label="Generate report" />
        <div className="grid grid-cols-3 gap-1">
          <QuickActionButton onClick={() => onOpenPanel("cart")} icon={<ShoppingCart className="h-4 w-4" />} label="Cart" compact />
          <QuickActionButton onClick={() => onOpenPanel("reports")} icon={<FileText className="h-4 w-4" />} label="Reports" compact />
          <QuickActionButton onClick={() => onOpenPanel("orders")} icon={<Package className="h-4 w-4" />} label="Orders" compact />
        </div>
        <div className="grid grid-cols-2 gap-1">
          <QuickActionButton onClick={() => onOpenPanel("preferences")} icon={<SlidersHorizontal className="h-4 w-4" />} label="Preferences" compact />
          {canOpenAgentOps ? (
            <Link
              href="/agent-ops"
              className="flex items-center justify-center gap-2 rounded-xl px-2 py-2 text-left text-xs font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 dark:text-slate-200 dark:hover:bg-slate-900"
            >
              <span className="text-teal-600 dark:text-teal-300"><Activity className="h-4 w-4" /></span>
              <span>AgentOps</span>
            </Link>
          ) : null}
        </div>
      </div>
      <Separator className="my-2" />
      <div className="max-h-80 space-y-3 overflow-y-auto px-1 pb-1">
        {promptSections.map((section) => (
          <div key={section.title} className="space-y-1">
            <div className="px-1 text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {section.title}
            </div>
            {section.prompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => onPrompt(prompt)}
                className="w-full rounded-lg px-2 py-1.5 text-left text-xs leading-5 text-slate-700 transition hover:bg-teal-50 hover:text-teal-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 dark:text-slate-300 dark:hover:bg-teal-950/40 dark:hover:text-teal-100"
              >
                {prompt}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function QuickActionButton({
  icon,
  label,
  compact,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  compact?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 rounded-xl px-2 py-2 text-left text-xs font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 dark:text-slate-200 dark:hover:bg-slate-900",
        compact && "justify-center",
      )}
    >
      <span className="text-teal-600 dark:text-teal-300">{icon}</span>
      <span>{label}</span>
    </button>
  );
}
