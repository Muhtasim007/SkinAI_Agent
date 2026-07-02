import type { ResponseMode } from "./plan-execute-reflect-controller";
import {
  COMPLETENESS_PROFILES,
  EvidenceCompletenessProfileName,
} from "./evidence-completeness-profiles";

export type EvidenceCompletenessResult = {
  passed: boolean;
  profileName: EvidenceCompletenessProfileName;
  responseMode: string;
  requiredPresent: string[];
  requiredMissing: string[];
  intentionallyAbsent: string[];
  score: number;
  safeFallbackCompatible: boolean;
  expertWarnings: string[];
};

export function checkEvidenceCompleteness(
  responseMode: ResponseMode,
  evidence: Record<string, any>
): EvidenceCompletenessResult {
  const requiredMissing: string[] = [];
  const requiredPresent: string[] = [];
  const intentionallyAbsent: string[] = [];
  const expertWarnings: string[] = [];

  // Determine profile name
  let profileName: EvidenceCompletenessProfileName = "out_of_scope";
  if (responseMode === "image_analysis") {
    if (evidence.safetyTriageLevel === "HIGH_RISK") {
      profileName = "high_risk_escalation";
    } else if (evidence.safetyTriageLevel === "UNCERTAIN" || evidence.acneSeverity === "UNCERTAIN") {
      profileName = "conservative_uncertain_support";
    } else {
      profileName = "standard_image_analysis";
    }
  } else if (responseMode === "product_recommendation") {
    profileName = "product_recommendation";
  } else if (responseMode === "greeting") {
    profileName = "greeting";
  } else if (responseMode === "general_help") {
    profileName = "general_help";
  } else if (responseMode === "privacy_answer") {
    profileName = "privacy_answer";
  } else if (responseMode === "cart_action") {
    profileName = "cart_action";
  } else if (responseMode === "report_generation") {
    profileName = "report_generation";
  } else if (responseMode === "high_risk_escalation") {
    profileName = "high_risk_escalation";
  } else if (responseMode === "conservative_uncertain_support") {
    profileName = "conservative_uncertain_support";
  }

  const profile = COMPLETENESS_PROFILES[profileName] || COMPLETENESS_PROFILES.out_of_scope;

  // 1. Verify required fields
  for (const field of profile.requiredFields) {
    const value = evidence[field];
    if (value === undefined || value === null || value === "") {
      requiredMissing.push(field);
    } else {
      requiredPresent.push(field);
    }
  }

  // 2. Verify intentionally absent fields
  for (const field of profile.intentionallyAbsentFields) {
    const value = evidence[field];
    if (value !== undefined && value !== null && value !== "" && value !== "unknown" && value !== "UNCERTAIN") {
      expertWarnings.push(`Field "${field}" should be intentionally absent for profile ${profileName} but was present.`);
    } else {
      intentionallyAbsent.push(field);
    }
  }

  // Calculate score
  const totalRequired = profile.requiredFields.length || 1;
  const score = requiredPresent.length / totalRequired;

  const passed = requiredMissing.length === 0;

  // Safe fallback compatibility check
  const isFallback =
    profileName === "conservative_uncertain_support" ||
    profileName === "high_risk_escalation";
  
  const safeFallbackCompatible = isFallback ? passed : true;

  return {
    passed,
    profileName,
    responseMode,
    requiredPresent,
    requiredMissing,
    intentionallyAbsent,
    score,
    safeFallbackCompatible,
    expertWarnings,
  };
}
