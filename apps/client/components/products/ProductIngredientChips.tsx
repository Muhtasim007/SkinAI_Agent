"use client";

import React from "react";
import { cn } from "@/lib/utils";

/** Classifies an ingredient into a display category. */
function classifyIngredient(ingredient: string): "gentle" | "active" | "spf" | "neutral" {
  const name = ingredient.toLowerCase().trim();

  // SPF / sunscreen
  if (
    name.includes("zinc oxide") ||
    name.includes("titanium dioxide") ||
    name.includes("avobenzone") ||
    name.includes("oxybenzone") ||
    name.includes("octocrylene") ||
    name.includes("sunscreen") ||
    name.includes("spf") ||
    name.includes("uv filter")
  )
    return "spf";

  // Gentle / barrier-support
  if (
    name.includes("ceramide") ||
    name.includes("glycerin") ||
    name.includes("panthenol") ||
    name.includes("squalane") ||
    name.includes("squalene") ||
    name.includes("niacinamide") ||
    name.includes("hyaluronic") ||
    name.includes("centella") ||
    name.includes("aloe") ||
    name.includes("allantoin") ||
    name.includes("bisabolol") ||
    name.includes("oat") ||
    name.includes("avena") ||
    name.includes("beta-glucan") ||
    name.includes("colloidal") ||
    name.includes("vitamin e") ||
    name.includes("tocopherol") ||
    name.includes("shea") ||
    name.includes("jojoba") ||
    name.includes("rosehip")
  )
    return "gentle";

  // Active / caution
  if (
    name.includes("retinol") ||
    name.includes("retinal") ||
    name.includes("retinoic") ||
    name.includes("tretinoin") ||
    name.includes("benzoyl peroxide") ||
    name.includes("salicylic acid") ||
    name.includes("glycolic acid") ||
    name.includes("lactic acid") ||
    name.includes("mandelic acid") ||
    name.includes("azelaic acid") ||
    name.includes("kojic acid") ||
    name.includes("alpha hydroxy") ||
    name.includes("aha") ||
    name.includes("bha") ||
    name.includes("alpha arbutin") ||
    name.includes("hydroquinone") ||
    name.includes("vitamin c") ||
    name.includes("ascorbic acid") ||
    name.includes("l-ascorbic") ||
    name.includes("tranexamic") ||
    name.includes("licorice") ||
    name.includes("bakuchiol") ||
    name.includes("copper peptide") ||
    name.includes("argireline") ||
    name.includes("growth factor")
  )
    return "active";

  return "neutral";
}

function ingredientLabel(name: string): string {
  const cls = classifyIngredient(name);
  if (cls === "gentle") return "barrier support";
  if (cls === "spf") return "sun protection support";
  if (cls === "active") return "active / acne-supportive";
  return name;
}

const chipStyles: Record<string, string> = {
  gentle:
    "border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-900/40 dark:bg-teal-950/30 dark:text-teal-300",
  active:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300",
  spf:
    "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/40 dark:bg-blue-950/30 dark:text-blue-300",
  neutral:
    "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400",
};

export function ProductIngredientChips({
  ingredients,
  maxVisible = 4,
  showLabels = false,
  className,
}: {
  ingredients?: string[];
  maxVisible?: number;
  /** Show category label ("barrier support", "acne-supportive") instead of ingredient name */
  showLabels?: boolean;
  className?: string;
}) {
  const [expanded, setExpanded] = React.useState(false);

  if (!ingredients || ingredients.length === 0) return null;

  const visible = expanded ? ingredients : ingredients.slice(0, maxVisible);
  const hiddenCount = ingredients.length - maxVisible;

  return (
    <div className={cn("space-y-1", className)}>
      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        Key Ingredients
      </div>
      <div className="flex flex-wrap gap-1">
        {visible.map((ingredient) => {
          const cls = classifyIngredient(ingredient);
          return (
            <span
              key={ingredient}
              title={ingredient}
              className={cn(
                "rounded-full border px-2 py-0.5 text-[10px] font-medium",
                chipStyles[cls]
              )}
            >
              {showLabels ? ingredientLabel(ingredient) : ingredient}
            </span>
          );
        })}
        {!expanded && hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            +{hiddenCount} more
          </button>
        )}
        {expanded && hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-medium text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            show less
          </button>
        )}
      </div>
      {/* Caution note for active ingredients */}
      {ingredients.some((i) => classifyIngredient(i) === "active") && (
        <p className="text-[10px] text-amber-600 dark:text-amber-400">
          Use-with-caution ingredient detected. Patch test first and introduce one product at a time.
        </p>
      )}
    </div>
  );
}
