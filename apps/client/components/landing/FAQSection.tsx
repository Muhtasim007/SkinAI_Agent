"use client";

import * as React from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

export function FAQSection() {
  const [openIndex, setOpenIndex] = React.useState<number | null>(null);

  const faqs = [
    {
      q: "Is this medical advice?",
      a: "No. SkinAgent AI provides non-diagnostic skincare guidance based on model-estimated visual parameters. It does not replace advice from a dermatologist or licensed clinician.",
    },
    {
      q: "Do you store my uploaded image?",
      a: "No. Raw image files, base64 binary codes, object URLs, and face crops are not stored in our database. Photos are analyzed in temporary local memory and deleted immediately; only estimated numerical parameters and reports are stored.",
    },
    {
      q: "How are products recommended?",
      a: "Products are searched from a database catalog matching your skin type and concerns. Recommendations undergo a safety pre-filter, LLM selection, and a validation guard to drop hallucinated or unsafe ingredients.",
    },
    {
      q: "Can I download my report?",
      a: "Yes. Once an analysis is generated, you can review it inside the report quick look modal and download a detailed vector-drawn PDF copy directly to your device.",
    },
    {
      q: "Can I track my orders?",
      a: "Yes. Our prototype features a fully functioning sandbox cart, checkout form, and shipping order tracker. The system generates order numbers and simulates delivery events for testing.",
    },
    {
      q: "What data does the administrator see?",
      a: "Administrators see system statistics (user logs, audit records, order status, catalog items). No plain passwords, full API keys, raw images, or secret system prompts are exposed on any administrative page.",
    },
    {
      q: "Is the catalog inventory real?",
      a: "No. The inventory consists of synthetic demo SKUs generated to test the recommendation engine, safety triage quota, and slot diversity constraints.",
    },
  ];

  return (
    <section id="faq" className="py-16 border-t border-slate-200/50 dark:border-slate-800/40">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center space-y-8">
        <div className="space-y-3">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Answers to common questions about privacy, medical boundaries, and product recommendations.
          </p>
        </div>

        <div className="space-y-3 text-left">
          {faqs.map((faq, i) => {
            const isOpen = openIndex === i;
            return (
              <div
                key={i}
                className="rounded-2xl border border-slate-200/60 bg-white/70 shadow-sm dark:border-slate-800/60 dark:bg-slate-950/70 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : i)}
                  className="flex w-full items-center justify-between px-5 py-4 text-xs font-bold text-slate-850 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-900/40 transition"
                >
                  <span>{faq.q}</span>
                  {isOpen ? <ChevronUp className="h-4 w-4 text-teal-600" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs leading-5 text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-900 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
