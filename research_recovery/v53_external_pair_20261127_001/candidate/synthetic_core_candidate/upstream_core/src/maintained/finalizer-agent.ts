/**
 * Deterministically formats the final response, ensuring non-diagnostic disclaimers are present.
 */
export function finalizeCouncilResponse(draftText: string, customDisclaimer?: string): string {
  let finalized = draftText.trim();
  const defaultDisclaimer = "This is non-diagnostic skincare guidance and does not replace a dermatologist or licensed clinician.";
  
  const hasDisclaimer = finalized.toLowerCase().includes("disclaimer") || 
                        finalized.toLowerCase().includes("does not replace") || 
                        finalized.toLowerCase().includes("licensed clinician");

  if (!hasDisclaimer) {
    finalized = `${finalized}\n\nDisclaimer: ${customDisclaimer || defaultDisclaimer}`;
  }

  return finalized;
}
