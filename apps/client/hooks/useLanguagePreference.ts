"use client";

import * as React from "react";
import { LanguageMode } from "@/lib/i18n/languages";
import { setGlobalLocale, getGlobalLocale } from "@/lib/i18n";

export function useLanguagePreference() {
  const [language, setLanguageState] = React.useState<LanguageMode>("en");

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("skinagent.languagePreference") as LanguageMode;
      if (stored === "en" || stored === "bn" || stored === "banglish") {
        setLanguageState(stored);
        setGlobalLocale(stored);
      } else {
        const globalLocale = getGlobalLocale();
        setLanguageState(globalLocale);
        localStorage.setItem("skinagent.languagePreference", globalLocale);
      }
    }
  }, []);

  const setLanguage = (lang: LanguageMode) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("skinagent.languagePreference", lang);
      setGlobalLocale(lang);
      setLanguageState(lang);
    }
  };

  return {
    language,
    setLanguage,
  };
}
