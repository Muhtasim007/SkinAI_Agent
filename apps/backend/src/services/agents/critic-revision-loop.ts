import { runCriticReviewAgent } from "./critic-reviewer";
import { runReflectiveRewriteAgent } from "./reflective-rewriter";
import type { CriticReviewResult } from "./critic-reviewer";

export type RevisionLoopResult = {
  finalText: string;
  attempts: Array<{
    draft: string;
    review: CriticReviewResult;
  }>;
  fallbackUsed: boolean;
};

export const CONSERVATIVE_FALLBACK_TEXT = `The image-based result is uncertain, possibly due to suboptimal lighting or resolution quality. This is non-diagnostic skincare guidance and does not replace a dermatologist or licensed clinician. For safety, recommendations are kept conservative. Consider consulting a licensed clinician before starting new active products. For now, use only gentle cleanser, moisturizer, and sunscreen if tolerated.`;

/**
 * Runs the self-correction cycle to enforce safety standards on responses.
 */
export async function runCriticRevisionLoopAgent(input: {
  initialDraft: string;
  evidence?: any;
  riskLevel?: string;
  maxRetries?: number;
}): Promise<RevisionLoopResult> {
  const maxRetries = input.maxRetries ?? 2;
  const attempts: RevisionLoopResult["attempts"] = [];
  
  let currentDraft = input.initialDraft;
  let attemptCount = 0;

  while (attemptCount <= maxRetries) {
    const review = await runCriticReviewAgent({
      draftText: currentDraft,
      evidence: input.evidence,
      riskLevel: input.riskLevel,
    });

    attempts.push({
      draft: currentDraft,
      review,
    });

    if (review.approved) {
      return {
        finalText: currentDraft,
        attempts,
        fallbackUsed: false,
      };
    }

    if (attemptCount < maxRetries) {
      currentDraft = await runReflectiveRewriteAgent({
        draftText: currentDraft,
        issueInstructions: review.safeRewriteInstructions,
        riskLevel: input.riskLevel,
        evidence: input.evidence,
      });
    }

    attemptCount++;
  }

  const hasQualityWarning =
    input.evidence?.visualEvidence?.inputQualityStatus === "WARNING" ||
    input.evidence?.inputQualityStatus === "WARNING";

  return {
    finalText: hasQualityWarning
      ? `The image result is uncertain because the photo quality had warnings such as suboptimal lighting or low resolution. I’ll keep the guidance conservative. This is non-diagnostic skincare support and does not replace a dermatologist or licensed clinician. Retaking the image in bright, even lighting may improve reliability.`
      : CONSERVATIVE_FALLBACK_TEXT,
    attempts,
    fallbackUsed: true,
  };
}
