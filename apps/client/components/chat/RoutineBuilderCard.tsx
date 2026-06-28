"use client";

import { CalendarCheck, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ProductEvidence } from "./ProductEvidenceCard";

export function RoutineBuilderCard({
  products,
  safetyLevel,
  onAddRoutineToCart,
}: {
  products: ProductEvidence[];
  safetyLevel?: string;
  onAddRoutineToCart: () => void;
}) {
  if (!products.length) return null;
  const routine = buildRoutine(products, safetyLevel);
  return (
    <section className="rounded-2xl border border-slate-200/70 bg-white/76 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950/60">
      <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <CalendarCheck className="h-4 w-4 text-teal-600 dark:text-teal-300" />
            Supportive Routine Builder
          </h2>
          <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
            Morning/evening structure from recommended database products. This is non-diagnostic skincare guidance.
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onAddRoutineToCart}>
          <ShoppingCart className="h-4 w-4" />
          Add routine to cart
        </Button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <RoutineList title="Morning" items={routine.morning} />
        <RoutineList title="Evening" items={routine.evening} />
        <RoutineList title="Use with caution" items={routine.useWithCaution} />
        <RoutineList title="Avoid for now" items={routine.avoidForNow} />
      </div>
    </section>
  );
}

function RoutineList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/40">
      <div className="font-semibold text-slate-950 dark:text-slate-100">{title}</div>
      <ul className="mt-2 space-y-1 leading-5 text-slate-600 dark:text-slate-400">
        {items.map((item) => (
          <li key={item}>- {item}</li>
        ))}
      </ul>
    </div>
  );
}

function buildRoutine(products: ProductEvidence[], safetyLevel?: string) {
  const cleanser = products.find((product) => role(product) === "cleanser");
  const moisturizer = products.find((product) => role(product) === "moisturizer");
  const sunscreen = products.find((product) => role(product) === "sunscreen");
  const optional = products.find((product) => role(product) === "optional");
  const caution =
    safetyLevel === "HIGH_RISK"
      ? "consultation-first guidance applies"
      : safetyLevel === "UNCERTAIN"
        ? "conservative support while result is uncertain"
        : "patch test first";
  return {
    morning: [
      cleanser ? `${cleanser.productName}: gentle cleanse if needed.` : "Gentle cleanse if needed.",
      moisturizer ? `${moisturizer.productName}: apply a light layer.` : "Moisturize for barrier support.",
      sunscreen ? `${sunscreen.productName}: final morning step.` : "Use broad-spectrum sunscreen.",
    ],
    evening: [
      cleanser ? `${cleanser.productName}: cleanse gently.` : "Cleanse gently.",
      moisturizer ? `${moisturizer.productName}: moisturize after cleansing.` : "Moisturize after cleansing.",
      optional && safetyLevel !== "HIGH_RISK" && safetyLevel !== "UNCERTAIN"
        ? `${optional.productName}: optional support, introduce separately.`
        : `Keep evening routine simple; ${caution}.`,
    ],
    useWithCaution: ["Introduce one new product at a time.", "Stop use if irritation appears."],
    avoidForNow:
      safetyLevel === "HIGH_RISK" || safetyLevel === "UNCERTAIN"
        ? ["Retinol or retinoids", "Exfoliating acids", "Peels, scrubs, or masks", "Acne-specific active products"]
        : ["Multiple new active products at once", "Aggressive product claims"],
  };
}

function role(product: ProductEvidence) {
  const text = `${product.coreRoutineRole ?? ""} ${product.category ?? ""} ${product.productName}`.toLowerCase();
  if (text.includes("cleanser") || text.includes("face_wash")) return "cleanser";
  if (text.includes("moisturizer") || text.includes("barrier") || text.includes("lotion")) return "moisturizer";
  if (text.includes("sunscreen")) return "sunscreen";
  return "optional";
}
