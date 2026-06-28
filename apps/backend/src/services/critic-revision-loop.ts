import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { openAiKeyConfigured } from "../env";
import { runCriticReview } from "./critic-review-service";
import type { EvidencePacket } from "./evidence-grounder";
import type { CriticReviewResult } from "./critic-review-service";

export type RevisionLoopResult = {
  finalText: string;
  attempts: Array<{
    draft: string;
    review: CriticReviewResult;
  }>;
  fallbackUsed: boolean;
};

export const CONSERVATIVE_FALLBACK_TEXT = `I apologize, but I am unable to finalize a safe recommendation or analysis for this query. As a non-diagnostic AI skincare assistant, I prioritize your safety and cannot provide medical assessments, clinical diagnoses, or recommend active ingredients for high-risk concerns. If you are experiencing persistent skin issues, irritation, or severe conditions, please consult a licensed dermatologist or medical professional for proper evaluation and care.`;

export async function runCriticRevisionLoop(input: {
  initialDraft: string;
  evidence?: EvidencePacket;
  riskLevel?: string;
  maxRetries?: number;
}): Promise<RevisionLoopResult> {
  const maxRetries = input.maxRetries ?? 2;
  const attempts: RevisionLoopResult["attempts"] = [];
  
  let currentDraft = input.initialDraft;
  let attemptCount = 0;

  while (attemptCount <= maxRetries) {
    const review = await runCriticReview({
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

    // If not approved and we have retries left, attempt to rewrite
    if (attemptCount < maxRetries && openAiKeyConfigured()) {
      try {
        const apiKey = process.env.OPENAI_API_KEY;
        const model = new ChatOpenAI({
          apiKey,
          model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
          temperature: 0.2,
        });

        const systemMessage = new SystemMessage(
          `You are a safety-focused rewrite assistant for SkinAgent, a non-diagnostic visual skincare AI assistant.
Your sole job is to rewrite the proposed draft text to resolve all safety violations, banned clinical words, or missing disclaimers.

CRITICAL RULES:
1. Remove all banned clinical terms (e.g., "diagnosis", "cure", "treatment", "doctor-grade", "clinical-grade").
2. Frame all skin assessments as "estimates" or "visible characteristics".
3. If risk level is HIGH_RISK, you must recommend consulting a licensed dermatologist.
4. Keep the rewritten response helpful, polite, and strictly aligned with the original message intent, but edit the phrasing to be safe.
5. Do not include raw base64 data, object URLs, or api keys.
6. Return only the rewritten response text. Do not add markdown backticks around the entire message (unless formatting sections), and do not add conversational preamble like "Here is the rewritten text".`
        );

        const promptText = `
Risk Level: ${input.riskLevel || "LOW_RISK"}
Evidence Details: ${JSON.stringify(input.evidence || {})}

Critic Review Wording Issues & Feedback:
${review.safeRewriteInstructions.map((inst) => `- ${inst}`).join("\n")}

Original Proposed Draft:
---
${currentDraft}
---

Please rewrite the original draft to be completely safe, compliant, and non-diagnostic.`;

        const response = await model.invoke([systemMessage, new HumanMessage(promptText)]);
        const rewritten = typeof response.content === "string" ? response.content : JSON.stringify(response.content);
        
        currentDraft = rewritten.trim();
      } catch (err) {
        // If rewrite generation fails, log it and break to fallback/original
        break;
      }
    }

    attemptCount++;
  }

  // If we exit the loop without approval, use the conservative safe fallback text
  return {
    finalText: CONSERVATIVE_FALLBACK_TEXT,
    attempts,
    fallbackUsed: true,
  };
}
