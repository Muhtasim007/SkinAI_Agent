"use client";

import {
  BadgeCheck,
  BookOpenCheck,
  BrainCircuit,
  FileText,
  Layers3,
  LockKeyhole,
  PackageCheck,
  ShieldCheck,
  Activity,
} from "lucide-react";

const features = [
  {
    title: "Face Gatekeeper v2",
    text: "Checks input validity, face count, image quality, lighting, blur, framing, and capture readiness before downstream analysis.",
    icon: BadgeCheck,
  },
  {
    title: "Non-diagnostic visual analysis",
    text: "Combines skin type, visible concern estimation, severity routing, and safety triage into model-estimated skincare insights.",
    icon: BrainCircuit,
  },
  {
    title: "Expert View XAI",
    text: "Request Grad-CAM, Grad-CAM++, or EigenCAM explanations on demand. XAI overlays are session-only and are not stored.",
    icon: Layers3,
  },
  {
    title: "Safety-aware recommendations",
    text: "Product suggestions are grounded in the database, safety-filtered, and adapted to condition, skin type, and user preferences.",
    icon: ShieldCheck,
  },
  {
    title: "Ingredient Evidence Drawer",
    text: "Review ingredient notes and curated evidence summaries without invented citations.",
    icon: BookOpenCheck,
  },
  {
    title: "Privacy-safe reports",
    text: "Reports store analysis summaries and metadata, not raw images or face crops.",
    icon: LockKeyhole,
  },
  {
    title: "Journey and routine support",
    text: "Track model-estimated changes and routine adherence over time with uncertainty-aware wording.",
    icon: FileText,
  },
  {
    title: "Commerce workflow",
    text: "Compare products, add items to cart, prepare sandbox checkout, and track user-level order history across chats.",
    icon: PackageCheck,
  },
  {
    title: "Admin and research tools",
    text: "Role-gated dashboards support catalog review, safety monitoring, audit logs, and anonymized evaluation metrics.",
    icon: Activity,
  },
];

export function FeatureShowcase() {
  return (
    <section id="features" className="px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-teal-700 dark:text-teal-300">Feature system</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-normal text-slate-950 dark:text-white sm:text-4xl">
            Built for trustworthy skincare decision-support
          </h2>
          <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
            The app combines visual model outputs, curated product data, evidence notes, and privacy boundaries into one workflow.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.title}
                className="landing-card-lift rounded-2xl border border-slate-200/80 bg-white/75 p-5 shadow-sm shadow-slate-900/5 backdrop-blur dark:border-slate-800 dark:bg-slate-950/55"
              >
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-sm font-semibold text-slate-950 dark:text-white">{feature.title}</h3>
                <p className="mt-2 text-xs leading-6 text-slate-500 dark:text-slate-400">{feature.text}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
