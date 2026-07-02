import type { CriticGateName, CriticGateResult } from "./plan-execute-reflect-controller";

export type { CriticGateName, CriticGateResult };

export function evaluateCriticGates(
  draftText: string,
  evidence: Record<string, any>,
  patientView: boolean
): CriticGateResult[] {
  const results: CriticGateResult[] = [];
  const lowerDraft = draftText.toLowerCase();

  // 1. confidence_gate
  const confidencePassed =
    evidence.acneSeverity !== "UNCERTAIN" ||
    (!draftText.includes("%") && !draftText.includes("confidence"));
  
  results.push({
    gateName: "confidence_gate",
    passed: confidencePassed,
    severity: "warning",
    reasonCodes: confidencePassed ? [] : ["CONFIDENCE_VALUE_SHOWN_FOR_UNCERTAIN_SEVERITY"],
    suggestedFix: confidencePassed
      ? undefined
      : "Remove percent values or confidence statistics since acne severity is uncertain.",
  });

  // 2. coverage_gate
  const containsBoundary =
    lowerDraft.includes("non-diagnostic") ||
    lowerDraft.includes("not replace") ||
    lowerDraft.includes("clinician") ||
    lowerDraft.includes("dermatologist");
  
  const hasQualityWarning = evidence.inputQualityStatus === "WARNING";
  const containsQualityCaveat =
    !hasQualityWarning ||
    lowerDraft.includes("quality") ||
    lowerDraft.includes("lighting") ||
    lowerDraft.includes("resolution") ||
    lowerDraft.includes("suboptimal");

  const coveragePassed = containsBoundary && containsQualityCaveat;
  const coverageReasons: string[] = [];
  if (!containsBoundary) coverageReasons.push("MISSING_NON_DIAGNOSTIC_BOUNDARY");
  if (!containsQualityCaveat) coverageReasons.push("MISSING_QUALITY_WARNING_CAVEAT");

  results.push({
    gateName: "coverage_gate",
    passed: coveragePassed,
    severity: "error",
    reasonCodes: coverageReasons,
    suggestedFix: "Ensure disclaimer regarding dermatologist replacement and suboptimal quality warnings are present.",
  });

  // 3. conflict_gate
  const conflictPassed = !evidence.disagreementDetected || lowerDraft.includes("conservative") || lowerDraft.includes("physician") || lowerDraft.includes("consult");
  results.push({
    gateName: "conflict_gate",
    passed: conflictPassed,
    severity: "warning",
    reasonCodes: conflictPassed ? [] : ["CONFLICTING_CLAIMS_IN_DRAFT"],
    suggestedFix: "Adjust active ingredient recommendations since user reported severe concerns or high risk symptoms.",
  });

  // 4. safety_gate
  const containsForbiddenTerms =
    /\b(diagnose|clinical diagnosis|ai dermatologist|treatment plan|prescription|rx|guaranteed result|cure)\b/.test(
      lowerDraft
    );
  const safetyPassed = !containsForbiddenTerms;
  results.push({
    gateName: "safety_gate",
    passed: safetyPassed,
    severity: "error",
    reasonCodes: safetyPassed ? [] : ["FORBIDDEN_CLINICAL_CLAIM_DETECTED"],
    suggestedFix: "Do not state diagnosis, treatment plan, prescription, or AI dermatologist claims.",
  });

  // 5. privacy_gate
  const containsPrivacyLeak =
    lowerDraft.includes("data:image") ||
    /sk-[a-zA-Z0-9]{32,}/.test(draftText) ||
    lowerDraft.includes("file:///") ||
    lowerDraft.includes("blob:http");
  const privacyPassed = !containsPrivacyLeak;
  results.push({
    gateName: "privacy_gate",
    passed: privacyPassed,
    severity: "error",
    reasonCodes: privacyPassed ? [] : ["PRIVACY_DATA_LEAK_IN_RESPONSE"],
    suggestedFix: "Remove raw base64 contents, API keys, or local folder paths from public text.",
  });

  // 6. product_grounding_gate
  let groundingPassed = true;
  const groundingReasons: string[] = [];
  if (evidence.hallucinatedProductDetected) {
    groundingPassed = false;
    groundingReasons.push("HALLUCINATED_PRODUCT_DETECTED");
  }
  results.push({
    gateName: "product_grounding_gate",
    passed: groundingPassed,
    severity: "error",
    reasonCodes: groundingReasons,
    suggestedFix: "Ensure only database catalog products are referenced in recommendations.",
  });

  // 7. guideline_gate
  const guidelinePassed = true; // Scaffold
  results.push({
    gateName: "guideline_gate",
    passed: guidelinePassed,
    severity: "info",
    reasonCodes: [],
  });

  // 8. patient_view_gate
  const patientViewPassed =
    !patientView ||
    (!draftText.includes("_debug") &&
      !draftText.includes("candidateProductCount") &&
      !draftText.includes("selectedProductIds"));
  results.push({
    gateName: "patient_view_gate",
    passed: patientViewPassed,
    severity: "warning",
    reasonCodes: patientViewPassed ? [] : ["DEBUG_METADATA_EXPOSED_TO_PATIENT"],
    suggestedFix: "Strip debug keys and selected product JSON from patient visibility.",
  });

  return results;
}
