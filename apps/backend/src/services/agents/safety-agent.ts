import { validateResponseSafety } from "../non-diagnostic-safety-validator";
import type { EvidencePacket } from "../evidence-grounder";

/**
 * Runs deterministic validation on drafts.
 */
export function checkDraftSafety(draftText: string, evidence?: EvidencePacket) {
  const result = validateResponseSafety(draftText, evidence);
  return {
    approved: result.signal === "GREEN",
    signal: result.signal,
    issueCodes: result.issueCodes,
    explanation: result.explanation
  };
}
