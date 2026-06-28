"use client";

import * as React from "react";

export type Locale = "en" | "bn" | "banglish";

export const translations = {
  en: {
    askPlaceholder: "Ask SkinAgent AI about skincare...",
    takePhoto: "Take Photo",
    uploadFile: "Upload File",
    patientView: "Patient View",
    expertView: "Expert View",
    routineTracker: "Routine Tracker",
    compareReports: "Compare Reports",
    privacyCenter: "Privacy Center",
    estimatedSkinType: "Estimated Skin Type",
    estimatedSeverity: "Estimated Severity",
    detectedLesions: "Detected Lesions",
    safetyTriageLevel: "Safety Triage Level",
    generateReport: "Generate Report",
    cameraQualityCheck: "Running live environment checks...",
    tooDark: "Too dark. Improve lighting.",
    faceCropGuide: "Align face inside oval frame",
    voiceInputTitle: "Voice Dictation",
    voiceListening: "Listening... speak now.",
    voiceIdle: "Click microphone to speak",
    voiceProcessing: "Processing speech...",
  },
  bn: {
    askPlaceholder: "ত্বকের যত্ন সম্পর্কে SkinAgent AI কে জিজ্ঞাসা করুন...",
    takePhoto: "ছবি তুলুন",
    uploadFile: "ফাইল আপলোড",
    patientView: "রোগীর ভিউ",
    expertView: "বিশেষজ্ঞ ভিউ",
    routineTracker: "রুটিন ট্র্যাকার",
    compareReports: "রিপোর্ট তুলনা",
    privacyCenter: "প্রাইভেসি সেন্টার",
    estimatedSkinType: "অনুমিত ত্বকের ধরন",
    estimatedSeverity: "অনুমিত তীব্রতা",
    detectedLesions: "চিহ্নিত ক্ষত",
    safetyTriageLevel: "সুরক্ষা ট্রিয়াজ স্তর",
    generateReport: "রিপোর্ট তৈরি করুন",
    cameraQualityCheck: "লাইভ পরিবেশ পরীক্ষা চলছে...",
    tooDark: "খুব অন্ধকার। আলো বাড়ান।",
    faceCropGuide: "ওভাল ফ্রেমের ভিতরে মুখমণ্ডল মেলান",
    voiceInputTitle: "ভয়েস ডিকটেশন",
    voiceListening: "শুনছি... এখন কথা বলুন।",
    voiceIdle: "কথা বলতে মাইক্রোফোনে ক্লিক করুন",
    voiceProcessing: "ভয়েস প্রসেস করা হচ্ছে...",
  },
  banglish: {
    askPlaceholder: "Skin er care niye SkinAgent AI ke jiggesh korun...",
    takePhoto: "Chobi tulun",
    uploadFile: "File upload",
    patientView: "Patient View",
    expertView: "Expert View",
    routineTracker: "Routine Tracker",
    compareReports: "Report Compare",
    privacyCenter: "Privacy Center",
    estimatedSkinType: "Estimated Skin Type",
    estimatedSeverity: "Estimated Severity",
    detectedLesions: "Detected Lesions",
    safetyTriageLevel: "Safety Triage Level",
    generateReport: "Report banan",
    cameraQualityCheck: "Live camera check choltose...",
    tooDark: "Beshi andhar. Light baran.",
    faceCropGuide: "Oval frame er bhitore face rakhun",
    voiceInputTitle: "Voice bolun",
    voiceListening: "Shuntesi... ekhon bolun.",
    voiceIdle: "Kotha bolte mic e click korun",
    voiceProcessing: "Kotha processing choltose...",
  },
};

export function getTranslation(key: keyof typeof translations.en, locale: Locale): string {
  return translations[locale]?.[key] || translations.en[key];
}

// Global simple custom event dispatcher for updates
export function setGlobalLocale(locale: Locale) {
  if (typeof window !== "undefined") {
    localStorage.setItem("skinagent.locale", locale);
    window.dispatchEvent(new CustomEvent("skinagent-locale-change", { detail: locale }));
  }
}

export function getGlobalLocale(): Locale {
  if (typeof window !== "undefined") {
    return (localStorage.getItem("skinagent.locale") as Locale) || "en";
  }
  return "en";
}

export function useTranslation() {
  const [locale, setLocale] = React.useState<Locale>("en");

  React.useEffect(() => {
    setLocale(getGlobalLocale());
    const handler = (e: Event) => {
      setLocale((e as CustomEvent).detail);
    };
    window.addEventListener("skinagent-locale-change", handler);
    return () => window.removeEventListener("skinagent-locale-change", handler);
  }, []);

  const t = React.useCallback((key: keyof typeof translations.en) => {
    return getTranslation(key, locale);
  }, [locale]);

  return { t, locale, setLocale: setGlobalLocale };
}
