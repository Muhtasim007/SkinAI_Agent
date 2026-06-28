"use client";

import * as React from "react";
import { ShieldCheck, Database, FlaskConical } from "lucide-react";
import type { UserConsentData } from "@/lib/backend";

interface ConsentSettingsProps {
  consent: UserConsentData;
  onUpdate: (newConsent: UserConsentData) => Promise<void>;
  saving: boolean;
}

export function ConsentSettings({ consent, onUpdate, saving }: ConsentSettingsProps) {
  const handleToggle = async (key: keyof UserConsentData) => {
    if (saving) return;
    const nextConsent = {
      ...consent,
      [key]: !consent[key],
    };
    await onUpdate(nextConsent);
  };

  return (
    <div className="space-y-4">
      <div className="border-b border-slate-100 pb-3 dark:border-slate-850">
        <h3 className="text-sm font-semibold text-slate-850 dark:text-slate-100 flex items-center gap-1.5">
          <ShieldCheck className="h-4.5 w-4.5 text-teal-600 dark:text-teal-400" />
          Consent & Sharing Settings
        </h3>
        <p className="text-[11px] text-slate-400 mt-0.5">
          Manage how your model-estimated metrics and metadata support ongoing clinical studies and visual analysis.
        </p>
      </div>

      <div className="space-y-3">
        {/* Local Visual Comparison Consent */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950 flex items-start justify-between gap-4">
          <div className="flex gap-3">
            <div className="rounded-lg bg-teal-50 p-2 text-teal-650 dark:bg-teal-955 dark:text-teal-450 mt-0.5 shrink-0">
              <Database className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Local Visual Comparison Caches
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                When enabled, the application temporarily saves locally cropped face previews inside browser local storage to enable the side-by-side Visual Comparison view. Raw images are never transmitted or stored on backend servers.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleToggle("visualComparisonConsent")}
            className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-teal-500/20 mt-1 ${
              consent.visualComparisonConsent ? "bg-teal-650 dark:bg-teal-400" : "bg-slate-200 dark:bg-slate-800"
            } ${saving ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <span
              className={`pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                consent.visualComparisonConsent ? "translate-x-4.5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {/* Clinical Studies Anonymized Research */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950 flex items-start justify-between gap-4">
          <div className="flex gap-3">
            <div className="rounded-lg bg-teal-50 p-2 text-teal-655 dark:bg-teal-955 dark:text-teal-455 mt-0.5 shrink-0">
              <FlaskConical className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Anonymized Skincare Research Contribution
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Opt-in to allow academic dermatology researchers to review anonymized analysis metadata (e.g., estimated skin type, acne severity counts) to improve decision-support model accuracy. No personal identification metrics or messages are ever shared.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleToggle("researchConsent")}
            className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-teal-500/20 mt-1 ${
              consent.researchConsent ? "bg-teal-650 dark:bg-teal-400" : "bg-slate-200 dark:bg-slate-800"
            } ${saving ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <span
              className={`pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                consent.researchConsent ? "translate-x-4.5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {/* Aggregated Diagnostics Evaluation */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950 flex items-start justify-between gap-4">
          <div className="flex gap-3">
            <div className="rounded-lg bg-teal-50 p-2 text-teal-660 dark:bg-teal-955 dark:text-teal-460 mt-0.5 shrink-0">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                Aggregated Diagnostics Evaluation Share
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Allow sharing aggregated statistical scores (e.g., percentage of reports passing gatekeeper checks) with application audit tools. This helps developers identify image processing and camera calibration failures without exposing user records.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleToggle("anonymizedResearchShare")}
            className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-teal-500/20 mt-1 ${
              consent.anonymizedResearchShare ? "bg-teal-650 dark:bg-teal-400" : "bg-slate-200 dark:bg-slate-800"
            } ${saving ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <span
              className={`pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                consent.anonymizedResearchShare ? "translate-x-4.5" : "translate-x-0"
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
