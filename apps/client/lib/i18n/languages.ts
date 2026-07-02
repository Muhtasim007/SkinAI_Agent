export type LanguageMode = "en" | "bn" | "banglish";

export type LanguageOption = {
  value: LanguageMode;
  label: string;
  shortLabel: string;
  supported: boolean;
  description: string;
};

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    value: "en",
    label: "English",
    shortLabel: "EN",
    supported: true,
    description: "English non-diagnostic chat and UI",
  },
  {
    value: "bn",
    label: "বাংলা",
    shortLabel: "BN",
    supported: true,
    description: "Bangla non-diagnostic chat and UI",
  },
  {
    value: "banglish",
    label: "Banglish",
    shortLabel: "MIX",
    supported: true,
    description: "Bangla-English mixed Roman chat and UI",
  },
];
