"use client";

type ChipAction =
  | { label: string; type: "prompt"; prompt: string }
  | { label: string; type: "action"; action: "generate_report" | "quick_look_report" | "open_reports" | "open_orders" | "routine" };

export function SmartFollowUpChips({
  safetyLevel,
  hasReport,
  onPrompt,
  onAction,
}: {
  safetyLevel?: string;
  hasReport: boolean;
  onPrompt: (prompt: string) => void;
  onAction: (action: ChipAction & { type: "action" }) => void;
}) {
  const chips = buildChips(safetyLevel, hasReport);
  if (!chips.length) return null;
  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white/76 p-3 shadow-sm dark:border-slate-800 dark:bg-slate-950/60">
      <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Smart follow-up actions</div>
      <div className="flex flex-wrap gap-2">
        {chips.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => (chip.type === "prompt" ? onPrompt(chip.prompt) : onAction(chip))}
            className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-teal-800 dark:hover:bg-teal-950/40"
          >
            {chip.label}
          </button>
        ))}
      </div>
    </section>
  );
}

function buildChips(level?: string, hasReport?: boolean): ChipAction[] {
  const reportChips: ChipAction[] = [
    { label: "Generate report", type: "action", action: "generate_report" },
    ...(hasReport ? [{ label: "Quick look report", type: "action" as const, action: "quick_look_report" as const }] : []),
  ];
  if (level === "HIGH_RISK") {
    return [
      ...reportChips,
      { label: "Show gentle support products only", type: "prompt", prompt: "Show only gentle supportive products from my recommendation." },
      { label: "Explain safety triage", type: "prompt", prompt: "Explain the safety triage in non-diagnostic language." },
      { label: "Track my routine", type: "action", action: "routine" },
    ];
  }
  if (level === "UNCERTAIN") {
    return [
      ...reportChips,
      { label: "Retake image tips", type: "prompt", prompt: "Give me tips to retake the image for a clearer non-diagnostic result." },
      { label: "Show safe basic routine", type: "action", action: "routine" },
      { label: "Explain uncertainty", type: "prompt", prompt: "Explain why the system used conservative skincare guidance." },
    ];
  }
  if (level === "MODERATE_RISK") {
    return [
      ...reportChips,
      { label: "Compare products", type: "prompt", prompt: "Compare the recommended products for my supportive routine." },
      { label: "Show reviews", type: "prompt", prompt: "Summarize reviews for the recommended products." },
      { label: "Build morning/evening routine", type: "action", action: "routine" },
    ];
  }
  return [
    ...reportChips,
    { label: "Build simple routine", type: "action", action: "routine" },
    { label: "Compare products", type: "prompt", prompt: "Compare the recommended products." },
    { label: "Add routine to cart", type: "action", action: "routine" },
  ];
}
