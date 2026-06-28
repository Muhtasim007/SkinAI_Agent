"use client";

import { ShieldCheck, Stethoscope } from "lucide-react";

export function PrivacySafetySection() {
  const checklists = [
    { title: "No Raw Image Storage", desc: "Uploaded images are processed locally in temporary memory for face detection and visual parameters. We do not store raw image binary, base64 data, or local file paths in the database." },
    { title: "HttpOnly Session Cookies", desc: "Authentication sessions are managed through protected, cryptographically hashed tokens inside HttpOnly cookies, shielding against XSS and localStorage leakage." },
    { title: "User-Wise Data Isolation", desc: "Every transaction, chat history, cart, order, and report metadata record is strictly isolated under user-scoped queries on the database level." },
    { title: "Role-Gated Access", desc: "Admin portal operations and researcher tools are role-gated. Researcher views restrict personal information (no user emails, raw text details, or keys are exposed)." },
    { title: "Safety Triage Pipeline", desc: "Our recommender enforces an automated triage filter, prioritizing doctor consultations first and avoiding active products for high-risk conditions." },
  ];

  return (
    <section id="safety" className="py-16 border-t border-slate-200/50 dark:border-slate-800/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 items-center">
          
          {/* Left Checklists Column */}
          <div className="lg:col-span-7 space-y-4 text-left">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Privacy and Safety Guardrails
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
              We design our privacy boundaries explicitly to isolate user data and enforce conservative skincare guidance without overclaims.
            </p>

            <div className="space-y-4">
              {checklists.map((c, i) => (
                <div key={i} className="flex gap-3 items-start">
                  <div className="mt-0.5 rounded-full bg-teal-50 p-1 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white">{c.title}</h3>
                    <p className="mt-0.5 text-[11px] leading-5 text-slate-500 dark:text-slate-400">{c.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Clinical Disclaimer Card */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="rounded-3xl border border-teal-200 bg-teal-50/40 p-6 dark:border-teal-900/40 dark:bg-teal-950/20 text-left space-y-4 max-w-[340px]">
              <div className="flex items-center gap-2 font-bold text-teal-800 dark:text-teal-300 text-sm">
                <Stethoscope className="h-5 w-5" />
                <h3>Clinical Disclaimer</h3>
              </div>
              
              <p className="text-xs leading-5 text-slate-600 dark:text-slate-400">
                SkinAgent AI is a research prototype designed to explore generative AI skincare recommendations.
              </p>
              
              <ul className="text-[11px] leading-5 text-slate-500 space-y-1 list-disc list-inside">
                <li>Non-diagnostic guidance only.</li>
                <li>Not a medical device.</li>
                <li>Provides non-diagnostic skincare support only.</li>
                <li>Does not replace a licensed dermatologist.</li>
              </ul>
              
              <p className="text-[10px] text-slate-400">
                Consult a physician if you experience severe skin irritation, cystic lesions, or persistent symptoms.
              </p>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
