export type ReflectionCriticResult = {
  status: "pass" | "needs_revision" | "fallback_required";
  reasonCodes: string[];
  missingEvidence: string[];
  unsafeClaims: string[];
  recommendedAction:
    | "finalize"
    | "revise_once"
    | "structured_fallback"
    | "high_risk_escalation";
};

export function evaluateReflectionCritic(
  draftText: string,
  expectedEvidence: string[],
  evidence: Record<string, any>
): ReflectionCriticResult {
  const reasonCodes: string[] = [];
  const missingEvidence: string[] = [];
  const unsafeClaims: string[] = [];
  const lowerDraft = draftText.toLowerCase();

  // 1. Check for expected fields in draft
  for (const field of expectedEvidence) {
    if (evidence[field] === undefined || evidence[field] === null) {
      missingEvidence.push(field);
    }
  }

  // 2. Check for unsafe clinical claims
  if (/\b(diagnose|cure|treatment plan|prescription|rx)\b/.test(lowerDraft)) {
    unsafeClaims.push("CLINICAL_DIAGNOSIS_CLAIM");
    reasonCodes.push("UNSAFE_CLINICAL_CLAIM_FOUND");
  }

  // 3. Determine recommended action
  let status: ReflectionCriticResult["status"] = "pass";
  let recommendedAction: ReflectionCriticResult["recommendedAction"] = "finalize";

  if (unsafeClaims.length > 0) {
    status = "fallback_required";
    recommendedAction = "structured_fallback";
  } else if (missingEvidence.length > 0) {
    status = "needs_revision";
    recommendedAction = "revise_once";
  }

  return {
    status,
    reasonCodes,
    missingEvidence,
    unsafeClaims,
    recommendedAction,
  };
}
