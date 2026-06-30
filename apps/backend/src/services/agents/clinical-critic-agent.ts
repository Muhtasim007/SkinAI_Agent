import { runCriticReviewAgent } from "./critic-reviewer";
import type { CriticReviewResult } from "./critic-reviewer";

/**
 * Invokes LLM clinical reviewer check when enabled.
 */
export async function runClinicalCriticCheck(
  draft: string,
  evidence?: any,
  riskLevel?: string
): Promise<CriticReviewResult> {
  return runCriticReviewAgent({
    draftText: draft,
    evidence,
    riskLevel
  });
}
