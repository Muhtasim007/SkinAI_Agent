import type { AcneSeverityGrade, LesionCounts } from "../../types/visual-pipeline";
import type { SelectiveDeferralResult } from "../../types/selective-deferral";

/**
 * Evaluates visual results against calibration parameters and risk boundaries.
 * Determines if the system should abstain from making confident assertions.
 */
export function evaluateSelectiveDeferral(input: {
  severity: AcneSeverityGrade;
  confidence?: number;
  uncertainty?: number;
  lesionCounts?: LesionCounts;
  inputQualityStatus?: string;
  redFlags?: string[];
}): SelectiveDeferralResult {
  const epistemicThreshold = Number(process.env.EPISTEMIC_UNCERTAINTY_THRESHOLD) || 0.45;
  const minConfidenceThreshold = Number(process.env.MIN_ACCEPTED_CONFIDENCE) || 0.60;
  
  const reasonCodes: string[] = [];
  let shouldAbstain = false;
  let riskLevel: SelectiveDeferralResult["riskLevel"] = "LOW_RISK";
  let recommendationPolicy: SelectiveDeferralResult["recommendationPolicy"] = "normal_support_allowed";

  // Rule 1: Input Quality Failures
  if (input.inputQualityStatus === "FAIL") {
    shouldAbstain = true;
    reasonCodes.push("POOR_INPUT_QUALITY");
    riskLevel = "UNCERTAIN";
    recommendationPolicy = "retake_image_required";
    return { shouldAbstain, riskLevel, reasonCodes, recommendationPolicy };
  }

  // Rule 2: Epistemic Uncertainty Threshold Checks
  if (input.uncertainty !== undefined && input.uncertainty >= epistemicThreshold) {
    shouldAbstain = true;
    reasonCodes.push("HIGH_EPISTEMIC_UNCERTAINTY");
    riskLevel = "UNCERTAIN";
    recommendationPolicy = "conservative_support_only";
  }

  // Rule 3: Minimum Softmax Confidence Limits
  if (input.confidence !== undefined && input.confidence < minConfidenceThreshold) {
    shouldAbstain = true;
    reasonCodes.push("LOW_CONFIDENCE_BELOW_MIN");
    riskLevel = "UNCERTAIN";
    recommendationPolicy = "conservative_support_only";
  }

  // Rule 4: Clinical Severity Exclusions (Severe/Very Severe)
  const severityStr = input.severity.toUpperCase();
  if (severityStr === "VERY_SEVERE" || severityStr === "SEVERE") {
    shouldAbstain = true;
    reasonCodes.push("CLINICAL_SEVERITY_LIMIT");
    riskLevel = "HIGH_RISK";
    recommendationPolicy = "consultation_first_no_product_push";
  }

  // Rule 5: Red-Flag Symptoms / Nodular Acne Detection
  if (input.lesionCounts?.nodules !== undefined && input.lesionCounts.nodules > 0) {
    shouldAbstain = true;
    reasonCodes.push("NODULAR_ACNE_DETECTED");
    riskLevel = "HIGH_RISK";
    recommendationPolicy = "consultation_first_no_product_push";
  }

  if (input.redFlags && input.redFlags.length > 0) {
    shouldAbstain = true;
    reasonCodes.push("RED_FLAG_SYMPTOMS");
    riskLevel = "HIGH_RISK";
    recommendationPolicy = "consultation_first_no_product_push";
  }

  // Final Calibration of Policies
  if (riskLevel === "HIGH_RISK") {
    shouldAbstain = true; // High risk always abstains from standard guidance
    recommendationPolicy = "consultation_first_no_product_push";
  } else if (riskLevel === "UNCERTAIN" || shouldAbstain) {
    riskLevel = "UNCERTAIN";
    recommendationPolicy = "conservative_support_only";
  } else {
    // Normal Low/Moderate path
    const isModerate = severityStr === "MODERATE";
    riskLevel = isModerate ? "MODERATE_RISK" : "LOW_RISK";
    recommendationPolicy = "normal_support_allowed";
  }

  return {
    shouldAbstain,
    riskLevel,
    reasonCodes,
    recommendationPolicy
  };
}
