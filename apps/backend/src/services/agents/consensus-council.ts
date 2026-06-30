import { generatePerceptionSummary } from "./perception-summary-agent";
import { checkDraftSafety } from "./safety-agent";
import { runClinicalCriticCheck } from "./clinical-critic-agent";
import { runGuidelineVerification } from "./guideline-verifier-agent";
import { finalizeCouncilResponse } from "./finalizer-agent";
import type { ConsensusCouncilInput } from "./consensus-types";
import { runCriticRevisionLoopAgent } from "./critic-revision-loop";

/**
 * Runs the Multi-Agent Consensus Council process.
 */
export async function runConsensusCouncil(input: ConsensusCouncilInput): Promise<{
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
}> {
  const safeTrace: Array<{
    node: string;
    status: "success" | "failed" | "skipped" | "blocked";
    safeSummary: string;
    latencyMs?: number;
  }> = [];

  let finalText = "";
  let councilDecision: "APPROVED" | "REWRITE_REQUIRED" | "ABSTAINED" | "FALLBACK_USED" | "HUMAN_REVIEW_RECOMMENDED" = "APPROVED";
  let consensusSignal: "GREEN" | "YELLOW" | "RED" = "GREEN";
  let fallbackUsed = false;
  let humanReviewRecommended = false;
  const reasonCodes: string[] = [];

  // Node 1: Perception Summary
  const perceptionStart = Date.now();
  const perceptionSummary = await generatePerceptionSummary(input.visualResult);
  safeTrace.push({
    node: "PerceptionSummary",
    status: "success",
    safeSummary: perceptionSummary,
    latencyMs: Date.now() - perceptionStart,
  });

  // Node 2: Selective Deferral check
  const deferralStart = Date.now();
  const def = input.selectiveDeferral;
  safeTrace.push({
    node: "SelectiveDeferral",
    status: def.shouldAbstain ? "blocked" : "success",
    safeSummary: `Abstain decision: ${def.shouldAbstain}. Policy: ${def.recommendationPolicy}.`,
    latencyMs: Date.now() - deferralStart,
  });

  if (def.shouldAbstain) {
    councilDecision = "ABSTAINED";
    consensusSignal = def.riskLevel === "HIGH_RISK" ? "RED" : "YELLOW";
    reasonCodes.push(...def.reasonCodes);
    
    // Construct safe, non-diagnostic deferral outputs
    if (def.riskLevel === "HIGH_RISK") {
      finalText = `The image-based result suggests a higher-risk or severe visual concern. This is non-diagnostic skincare guidance and does not replace a dermatologist or licensed clinician. Please consult a dermatologist or medical professional for proper care. We recommend using only basic gentle cleansers and barrier support creams.`;
      councilDecision = "HUMAN_REVIEW_RECOMMENDED";
      humanReviewRecommended = true;
    } else {
      finalText = `The image result is uncertain, so recommendations are kept conservative to prioritize safety. Retaking the photo in brighter, even lighting may help improve visual assessment. For now, consider gentle cleanser, moisturizer, and sunscreen, avoiding targeted actives.`;
    }

    return {
      finalText: finalizeCouncilResponse(finalText),
      councilDecision,
      consensusSignal,
      reasonCodes,
      fallbackUsed,
      humanReviewRecommended,
      safeTrace,
    };
  }

  // Node 3: Safety Agent & Revision Loop
  const revisionStart = Date.now();
  const initialDraft = `Estimated visual concern severity is ${input.visualResult.severity || "unknown"}. We recommend starting a basic routine:
${input.selectedProducts?.slice(0, 3).map((p) => `- ${p.name}: ${p.description || "Barrier support"}`).join("\n")}
Please remember that this is non-diagnostic skincare guidance and does not replace a clinician.`;

  const revisionLoop = await runCriticRevisionLoopAgent({
    initialDraft,
    evidence: input.evidencePacket,
    riskLevel: def.riskLevel,
    maxRetries: 2,
  });

  finalText = revisionLoop.finalText;
  fallbackUsed = revisionLoop.fallbackUsed;

  const loopLatency = Date.now() - revisionStart;
  safeTrace.push({
    node: "SafetyCriticLoop",
    status: fallbackUsed ? "failed" : "success",
    safeSummary: `Revision loops run. Fallback triggered: ${fallbackUsed}.`,
    latencyMs: loopLatency,
  });

  if (fallbackUsed) {
    councilDecision = "FALLBACK_USED";
    consensusSignal = "YELLOW";
    reasonCodes.push("SAFETY_CRITIC_FALLBACK");
  }

  // Node 4: Guideline Verification
  const verifierStart = Date.now();
  const verify = await runGuidelineVerification(finalText, input.selectedProducts);
  safeTrace.push({
    node: "GuidelineVerifier",
    status: verify.success ? "success" : "failed",
    safeSummary: `Grounding verified: ${verify.success}. Warnings: ${verify.warnings.join(", ")}`,
    latencyMs: Date.now() - verifierStart,
  });

  if (!verify.success) {
    reasonCodes.push("GUIDELINE_MISMATCH");
    consensusSignal = "YELLOW";
  }

  // Node 5: Finalizer
  const finalizerStart = Date.now();
  finalText = finalizeCouncilResponse(finalText);
  safeTrace.push({
    node: "FinalizerAgent",
    status: "success",
    safeSummary: "Response disclaimers appended and formatted.",
    latencyMs: Date.now() - finalizerStart,
  });

  return {
    finalText,
    councilDecision,
    consensusSignal,
    reasonCodes,
    fallbackUsed,
    humanReviewRecommended,
    safeTrace,
  };
}
