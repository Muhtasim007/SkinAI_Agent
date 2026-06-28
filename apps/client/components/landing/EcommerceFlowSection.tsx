"use client";

import { ShoppingCart, CreditCard, ShieldCheck, MapPin } from "lucide-react";

export function EcommerceFlowSection() {
  const steps = [
    {
      icon: ShoppingCart,
      title: "Add Recommended Products",
      desc: "Every suggested product contains custom safety notes explaining why it was selected. Click Add to Cart to queue items instantly.",
    },
    {
      icon: CreditCard,
      title: "Sandbox Checkout",
      desc: "Verify your products, review non-diagnostic disclaimers, and submit a protected mock checkout session with no payment required.",
    },
    {
      icon: MapPin,
      title: "Historical Order Tracking",
      desc: "Your shopping history remains persistent across chats. Generate order numbers and track sandbox delivery events in real-time.",
    },
  ];

  return (
    <section className="py-16 border-t border-slate-200/50 dark:border-slate-800/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 items-center">
          
          {/* Left Side Copy Column */}
          <div className="lg:col-span-6 space-y-5 text-left">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Persistent Sandbox Commerce
            </h2>
            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 leading-relaxed">
              Move from recommendation to action with database-backed cart, sandbox checkout, and user-level order history.
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Skincare suggestions are linked directly to active catalog products. You can queue items, manage cart quantities, accept sandbox shipping disclaimers, and generate persistent orders that carry over across conversations.
            </p>
            
            <div className="grid gap-4 sm:grid-cols-3 pt-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span>1000+ SKU Catalog</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span>Disclaimer-Locked Checkout</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span>Cross-Chat History</span>
              </div>
            </div>
          </div>

          {/* Right Cards Column */}
          <div className="lg:col-span-6 space-y-4 text-left">
            {steps.map((s, i) => {
              const Icon = s.icon;
              return (
                <div
                  key={i}
                  className="flex gap-4 rounded-3xl border border-slate-200/70 bg-white/70 p-5 shadow-sm dark:border-slate-800/60 dark:bg-slate-950/70"
                >
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{s.title}</h3>
                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{s.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      </div>
    </section>
  );
}
