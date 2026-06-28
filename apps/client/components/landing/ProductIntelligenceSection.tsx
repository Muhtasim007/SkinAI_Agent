"use client";

import { CircleDollarSign, FlaskConical, ListChecks, RotateCw, ShieldCheck, ShoppingCart } from "lucide-react";

const cards = [
  {
    title: "Safety-aware recommendation",
    detail: "Filters active ingredients when triage policy calls for conservative guidance.",
    icon: ShieldCheck,
  },
  {
    title: "Ingredient evidence",
    detail: "Shows curated notes and source metadata without invented citations.",
    icon: FlaskConical,
  },
  {
    title: "Product compare",
    detail: "Reviews safety profile, price, ingredient fit, and evidence coverage.",
    icon: CircleDollarSign,
  },
  {
    title: "Routine role mapping",
    detail: "Keeps cleanser, moisturizer, sunscreen, and optional support steps easy to scan.",
    icon: ListChecks,
  },
  {
    title: "Novelty-aware variety",
    detail: "Avoids repeating recently suggested items when safe alternatives exist.",
    icon: RotateCw,
  },
  {
    title: "Sandbox commerce",
    detail: "Supports cart, compare, checkout preparation, and order history for demos.",
    icon: ShoppingCart,
  },
];

const sampleProducts = [
  {
    name: "Gentle Cleanser",
    role: "cleanser",
    ingredients: ["glycerin", "panthenol"],
    badge: "LOW_RISK fit",
  },
  {
    name: "Barrier Moisturizer",
    role: "moisturizer",
    ingredients: ["ceramides", "squalane"],
    badge: "barrier support",
  },
  {
    name: "Mineral Sunscreen",
    role: "AM protection",
    ingredients: ["zinc oxide", "titanium dioxide"],
    badge: "SPF support",
  },
];

export function ProductIntelligenceSection() {
  return (
    <section className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div className="rounded-3xl border border-slate-200/80 bg-white/75 p-4 shadow-xl shadow-slate-900/5 backdrop-blur dark:border-slate-800 dark:bg-slate-950/55">
            <div className="grid gap-3">
              {sampleProducts.map((product) => (
                <div key={product.name} className="landing-card-lift rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-950 dark:text-white">{product.name}</h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Routine role: {product.role}</p>
                    </div>
                    <span className="rounded-full bg-teal-100 px-2 py-1 text-[10px] font-bold text-teal-800 dark:bg-teal-950 dark:text-teal-200">
                      {product.badge}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {product.ingredients.map((ingredient) => (
                      <span key={ingredient} className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                        {ingredient}
                      </span>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {["Evidence", "Safety badge", "Add to cart"].map((item) => (
                      <span key={item} className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-slate-500 ring-1 ring-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:ring-slate-800">
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.24em] text-teal-700 dark:text-teal-300">Product intelligence</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-normal text-slate-950 dark:text-white sm:text-4xl">
              Grounded recommendations with explainable ingredient support
            </h2>
            <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
              Product cards connect routine role, safety profile, ingredient notes, and cart actions without replacing professional advice.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {cards.map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.title} className="flex gap-3 rounded-2xl border border-slate-200/80 bg-white/70 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-teal-600 dark:text-teal-300" />
                    <div>
                      <h3 className="text-sm font-semibold text-slate-950 dark:text-white">{card.title}</h3>
                      <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{card.detail}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
