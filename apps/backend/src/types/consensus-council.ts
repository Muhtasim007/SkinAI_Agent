import type { LocalVisualPipelineResult } from "./visual-pipeline";

export type ConsensusCouncilResult = {
  finalText: string;
  councilDecision:
    | "APPROVED"
    | "REWRITE_REQUIRED"
    | "ABSTAINED"
    | "FALLBACK_USED"
    | "HUMAN_REVIEW_RECOMMENDED";
  consensusSignal: "GREEN" | "YELLOW" | "RED";
  reasonCodes: string[];
  fallbackUsed: boolean;
  humanReviewRecommended: boolean;
  safeTrace: Array<{
    node: string;
    status: "success" | "failed" | "skipped" | "blocked";
    safeSummary: string;
    latencyMs?: number;
  }>;
};
