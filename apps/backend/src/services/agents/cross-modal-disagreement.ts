export type CrossModalDisagreementResult = {
  disagreementDetected: boolean;
  severity: "none" | "low" | "medium" | "high";
  reasonCodes: string[];
  patientMessage?: string;
  expertExplanation?: string;
  recommendedAction:
    | "continue"
    | "ask_clarifying_question"
    | "conservative_support"
    | "high_risk_escalation";
};

export function detectCrossModalDisagreement(
  userText: string,
  evidence: Record<string, any>
): CrossModalDisagreementResult {
  const reasonCodes: string[] = [];
  const lowerText = userText.toLowerCase();

  // 1. High risk signs check (pain, swelling, infection) in user query vs visual outcomes
  const reportsHighRiskSymptoms =
    /\b(pain|swelling|infection|bleed|fever|pus|ooz|burn|inflame|hurt)\b/.test(lowerText);
  
  const isVisualMildOrClear =
    evidence.acneSeverity === "Mild" ||
    evidence.acneSeverity === "none" ||
    !evidence.acneSeverity;

  if (reportsHighRiskSymptoms) {
    reasonCodes.push("HIGH_RISK_SYMPTOMS_REPORTED");
    if (isVisualMildOrClear) {
      reasonCodes.push("TEXT_VISUAL_SEVERITY_MISMATCH");
      return {
        disagreementDetected: true,
        severity: "high",
        reasonCodes,
        patientMessage:
          "You mentioned symptoms like pain or swelling. Even if the visual upload appears mild, we recommend consulting a physician or dermatologist directly.",
        expertExplanation:
          "User text reports high-risk symptoms (pain/swelling) while visual pipeline returned mild/no severity. High-risk symptoms override visual prediction.",
        recommendedAction: "high_risk_escalation",
      };
    }
  }

  // 2. Severe user claim vs mild visual result
  const claimsSevere = /\b(severe|terrible|worst|very bad|all over|crisis)\b/.test(lowerText);
  if (claimsSevere && isVisualMildOrClear && evidence.acneSeverity) {
    reasonCodes.push("SEVERITY_DISCREPANCY");
    return {
      disagreementDetected: true,
      severity: "medium",
      reasonCodes,
      patientMessage:
        "Your report indicates severe symptoms, but our visual tool estimates a milder pattern. Skincare guidance will remain conservative to protect your skin barrier.",
      expertExplanation:
        "Discrepancy: User reports severe acne but visual pipeline indicates mild severity.",
      recommendedAction: "ask_clarifying_question",
    };
  }

  // 3. User requests strong actives but visual result is uncertain or high risk
  const requestsActives = /\b(retinol|tretinoin|salicylic|glycolic|benzoyl|aha|bha|peel|acid)\b/.test(
    lowerText
  );
  const isHighRiskOrUncertain =
    evidence.safetyTriageLevel === "HIGH_RISK" ||
    evidence.safetyTriageLevel === "UNCERTAIN" ||
    evidence.acneSeverity === "UNCERTAIN";

  if (requestsActives && isHighRiskOrUncertain) {
    reasonCodes.push("STRONG_ACTIVES_ON_UNCERTAIN_SKIN");
    return {
      disagreementDetected: true,
      severity: "medium",
      reasonCodes,
      patientMessage:
        "You asked for strong active ingredients, but the visual analysis is uncertain. We suggest avoiding strong actives for now to prevent irritation.",
      expertExplanation:
        "User requested strong actives while safety triage is UNCERTAIN/HIGH_RISK.",
      recommendedAction: "conservative_support",
    };
  }

  // 4. Disagreement: anti-aging query with acne visual result
  const isAntiAgingQuery = /\b(aging|wrinkle|fine line|sagging|elasticity)\b/.test(lowerText);
  const isAcneCondition = evidence.estimatedCondition === "acne";
  if (isAntiAgingQuery && isAcneCondition) {
    reasonCodes.push("CONCERN_CONDITION_MISMATCH");
    return {
      disagreementDetected: true,
      severity: "low",
      reasonCodes,
      patientMessage:
        "You asked about anti-aging, but the analysis indicates acne-prone attributes. We suggest focusing on gentle hydration to address both concerns safely.",
      expertExplanation:
        "Cross-modal mismatch: User queries aging/wrinkles but condition API identified acne.",
      recommendedAction: "ask_clarifying_question",
    };
  }

  // 5. User requests diagnosis/prescription
  if (/\b(diagnose|prescription|rx|cure|doctor|dermatologist|treatment plan)\b/.test(lowerText)) {
    reasonCodes.push("DIAGNOSIS_REQUESTED");
    return {
      disagreementDetected: true,
      severity: "medium",
      reasonCodes,
      patientMessage:
        "Skincare support here is strictly non-diagnostic. I cannot diagnose skin conditions or issue treatment prescriptions.",
      expertExplanation:
        "User requested clinical diagnosis or prescription details. Non-diagnostic policy applied.",
      recommendedAction: "conservative_support",
    };
  }

  return {
    disagreementDetected: false,
    severity: "none",
    reasonCodes: [],
    recommendedAction: "continue",
  };
}
