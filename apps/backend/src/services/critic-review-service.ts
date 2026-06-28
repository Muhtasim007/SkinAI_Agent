import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { openAiKeyConfigured } from "../env";
import { CRITIC_SAFETY_RUBRICS, getCriticSystemPrompt } from "./critic-rubrics";
import { validateResponseSafety } from "./non-diagnostic-safety-validator";
import type { EvidencePacket } from "./evidence-grounder";

export type CriticReviewResult = {
  approved: boolean;
  issueCodes: string[];
  safeRewriteInstructions: string[];
  rubricScore: number;
};

export async function runCriticReview(input: {
  draftText: string;
  evidence?: EvidencePacket;
  riskLevel?: string;
  forceLLM?: boolean;
}): Promise<CriticReviewResult> {
  // First, run deterministic validation
  const deterministicResult = validateResponseSafety(input.draftText, input.evidence);
  
  // Decide whether to run LLM critic
  const hasDeterministicIssues = deterministicResult.signal !== "GREEN";
  const isSensitiveRisk = input.riskLevel === "HIGH_RISK" || input.riskLevel === "UNCERTAIN";
  const shouldRunLLM = (hasDeterministicIssues || isSensitiveRisk || input.forceLLM) &&
                        openAiKeyConfigured() &&
                        process.env.CRITIC_REVIEW_ENABLED === "true";

  if (!shouldRunLLM) {
    // Return formatted result from deterministic validator
    return {
      approved: deterministicResult.signal === "GREEN",
      issueCodes: deterministicResult.issueCodes,
      safeRewriteInstructions: deterministicResult.explanation,
      rubricScore: deterministicResult.signal === "GREEN" ? 100 : deterministicResult.signal === "YELLOW" ? 75 : 40,
    };
  }

  try {
    const apiKey = process.env.OPENAI_API_KEY;
    const model = new ChatOpenAI({
      apiKey,
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      temperature: 0.0,
      modelKwargs: { response_format: { type: "json_object" } },
    });

    const systemPrompt = getCriticSystemPrompt(CRITIC_SAFETY_RUBRICS);
    const contextInfo = {
      riskLevel: input.riskLevel,
      evidence: input.evidence,
      deterministicValidation: {
        signal: deterministicResult.signal,
        issueCodes: deterministicResult.issueCodes,
        explanation: deterministicResult.explanation,
      }
    };

    const response = await model.invoke([
      new SystemMessage(systemPrompt),
      new HumanMessage(
        `Context metadata: ${JSON.stringify(contextInfo)}
        Proposed Draft Text:
        ---
        ${input.draftText}
        ---`
      ),
    ]);

    const raw = typeof response.content === "string" ? response.content : JSON.stringify(response.content);
    const parsed = JSON.parse(raw.trim());

    return {
      approved: typeof parsed.approved === "boolean" ? parsed.approved : false,
      issueCodes: Array.isArray(parsed.issueCodes) ? parsed.issueCodes : [],
      safeRewriteInstructions: Array.isArray(parsed.safeRewriteInstructions) ? parsed.safeRewriteInstructions : [],
      rubricScore: typeof parsed.rubricScore === "number" ? parsed.rubricScore : 50,
    };
  } catch (err) {
    // On LLM failure, fall back to deterministic safety validator results
    return {
      approved: deterministicResult.signal === "GREEN",
      issueCodes: [...deterministicResult.issueCodes, "CRITIC_LLM_ERROR"],
      safeRewriteInstructions: [
        ...deterministicResult.explanation,
        `Critic LLM failed: ${err instanceof Error ? err.message : String(err)}`
      ],
      rubricScore: deterministicResult.signal === "GREEN" ? 90 : 50,
    };
  }
}
