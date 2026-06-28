import type { SafetyTriageLevel } from "../types/journal";
import type { StoredSkinAnalysis } from "./skin-apis";

export type SafetyTriageResult = {
  level: SafetyTriageLevel;
  reasons: string[];
  consultationFirst: boolean;
  safetyRulesTriggered: string[];
};

type TriageInput = {
  analysis?: StoredSkinAnalysis | null;
  userMessage?: string;
};

export function computeSafetyTriage(input: TriageInput): SafetyTriageResult {
  const analysis = input.analysis ?? undefined;
  const reasons: string[] = [];
  const safetyRulesTriggered: string[] = [];

  if (hasRedFlagSymptom(input.userMessage)) {
    reasons.push("The request mentions a possible red-flag symptom.");
    safetyRulesTriggered.push("RED_FLAG_SYMPTOM");
    return build("HIGH_RISK", reasons, safetyRulesTriggered);
  }

  const status = analysis?.apiSourceStatus;
  if (!analysis) {
    reasons.push("No skin-analysis result is available.");
    safetyRulesTriggered.push("MISSING_SKIN_ANALYSIS");
    return build("UNCERTAIN", reasons, safetyRulesTriggered);
  }

  if (
    status?.skinCondition !== "success"
  ) {
    reasons.push("The skin-condition API did not return a usable successful result.");
    safetyRulesTriggered.push(status?.skinCondition === "failed" ? "SKIN_CONDITION_API_FAILED" : "SKIN_CONDITION_API_PARSE_UNCERTAIN");
    return build("UNCERTAIN", reasons, safetyRulesTriggered);
  }

  if (status?.skinType !== "success") {
    reasons.push("The skin-type API did not return a usable successful result.");
    safetyRulesTriggered.push("SKIN_TYPE_API_FAILED");
    return build("UNCERTAIN", reasons, safetyRulesTriggered);
  }

  if (!analysis.condition || analysis.condition === "unknown") {
    reasons.push("The estimated skin condition is unknown.");
    safetyRulesTriggered.push("UNKNOWN_CONDITION");
    return build("UNCERTAIN", reasons, safetyRulesTriggered);
  }

  if (analysis.recommendation_policy === "doctor_consultation_suggested") {
    reasons.push("The visual API policy recommends doctor consultation first.");
    safetyRulesTriggered.push("DOCTOR_CONSULTATION_POLICY");
    return build("HIGH_RISK", reasons, safetyRulesTriggered);
  }

  const severity = analysis.severity?.toLowerCase();
  if (severity === "severe" || severity === "verysevere" || severity === "very_severe" || severity === "very severe") {
    reasons.push("The image analysis suggests a severe acne category.");
    safetyRulesTriggered.push("HIGH_SEVERITY_ACNE");
    return build("HIGH_RISK", reasons, safetyRulesTriggered);
  }

  if (analysis.condition === "acne" && (severity === "mild" || severity === "moderate")) {
    reasons.push("The image analysis suggests a mild or moderate acne category.");
    safetyRulesTriggered.push(`MODERATE_RISK_${severity.toUpperCase()}_ACNE`);
    return build("MODERATE_RISK", reasons, safetyRulesTriggered);
  }

  if (analysis.condition === "acne" && analysis.acneSeverityRequired && !analysis.severity) {
    reasons.push("Acne-like signals were detected, but severity is unavailable.");
    safetyRulesTriggered.push("ACNE_SEVERITY_NOT_AVAILABLE");
    return build("UNCERTAIN", reasons, safetyRulesTriggered);
  }

  if (isStableKnownNonAcneCondition(analysis.condition)) {
    reasons.push("A stable known non-acne condition class was parsed.");
    safetyRulesTriggered.push("STABLE_NON_ACNE_RESULT");
    return build("LOW_RISK", reasons, safetyRulesTriggered);
  }

  reasons.push("The estimated condition is not recognized enough for personalization.");
  safetyRulesTriggered.push("SKIN_CONDITION_API_PARSE_UNCERTAIN");
  return build("UNCERTAIN", reasons, safetyRulesTriggered);
}

function build(
  level: SafetyTriageLevel,
  reasons: string[],
  safetyRulesTriggered: string[],
): SafetyTriageResult {
  return {
    level,
    reasons,
    consultationFirst: level === "HIGH_RISK",
    safetyRulesTriggered,
  };
}

function hasRedFlagSymptom(text?: string) {
  if (!text) return false;
  return /\b(bleeding|pus|infection|infected|fever|severe pain|swelling|rapidly spreading|open wound|burn|allergic reaction)\b/i.test(
    text,
  );
}

function isStableKnownNonAcneCondition(condition: StoredSkinAnalysis["condition"]) {
  return (
    condition === "normal" ||
    condition === "pores" ||
    condition === "wrinkles" ||
    condition === "spots" ||
    condition === "dark_spots"
  );
}
