import type { RoutinePolicyResult } from "../types/journal";
import type { SafetyTriageResult } from "./safety-triage";
import type { StoredSkinAnalysis } from "./skin-apis";

export function buildRoutinePolicy(input: {
  triage: SafetyTriageResult;
  analysis?: StoredSkinAnalysis | null;
}): RoutinePolicyResult {
  const skinType = input.analysis?.type;
  const condition = input.analysis?.condition;

  if (input.triage.level === "HIGH_RISK") {
    return {
      morning: [
        "Consult a dermatologist or doctor before starting targeted products.",
        "Use a gentle cleanser if your skin tolerates cleansing.",
        "Use a simple moisturizer and broad-spectrum sunscreen.",
      ],
      evening: [
        "Use a gentle cleanser.",
        "Use a simple moisturizer.",
      ],
      useWithCaution: [
        "Strong exfoliants",
        "Retinoids",
        "High-strength acne actives",
      ],
      avoidForNow: ["Layering multiple active treatments"],
      notes: [
        "This is non-diagnostic skincare guidance and does not replace clinical care.",
      ],
    };
  }

  if (input.triage.level === "UNCERTAIN") {
    return {
      morning: [
        "Use a gentle cleanser.",
        "Use a simple moisturizer.",
        "Use broad-spectrum sunscreen.",
      ],
      evening: ["Use a gentle cleanser.", "Use a simple moisturizer."],
      useWithCaution: ["Strong exfoliants", "Fragranced products"],
      avoidForNow: ["Over-personalized active-heavy routines"],
      notes: [
        "Retake the image in good lighting if you want a more confident analysis.",
      ],
    };
  }

  const caution = ["Patch test new products before regular use."];
  if (skinType === "dry") caution.push("Strong exfoliants may feel drying.");
  if (condition === "acne") {
    caution.push("Avoid heavy or oily products if they appear to worsen congestion.");
  }

  return {
    morning: [
      "Cleanse gently.",
      "Use a moisturizer suited to your skin comfort.",
      "Finish with broad-spectrum sunscreen.",
    ],
    evening: [
      "Cleanse gently.",
      condition === "acne"
        ? "Use one acne-supportive product at a time if tolerated."
        : "Use a simple hydrating or barrier-supportive product.",
      "Moisturize.",
    ],
    useWithCaution: caution,
    avoidForNow: ["Prescription-style claims or cure-focused routines"],
    notes: [
      "Introduce new products gradually and stop if irritation occurs.",
    ],
  };
}
