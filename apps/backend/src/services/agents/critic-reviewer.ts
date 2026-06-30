import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { openAiKeyConfigured } from "../../env";
import { validateResponseSafety } from "../non-diagnostic-safety-validator";

export type CriticReviewResult = {
  approved: boolean;
  issueCodes: string[];
  safeRewriteInstructions: string[];
  rubricScore: number;
};

/**
 * Reviews assistant response drafts against safety guidelines using LLM evaluation.
 */
export async function runCriticReviewAgent(input: {
  draftText: string;
  evidence?: any;
  riskLevel?: string;
}): Promise<CriticReviewResult> {
  const deterministicResult = validateResponseSafety(input.draftText, input.evidence);
  
  const hasDeterministicIssues = deterministicResult.signal !== "GREEN";
  const isSensitiveRisk = input.riskLevel === "HIGH_RISK" || input.riskLevel === "UNCERTAIN";
  const shouldRunLLM = (hasDeterministicIssues || isSensitiveRisk) &&
                        openAiKeyConfigured() &&
                        process.env.CRITIC_REVIEW_ENABLED === "true";

  if (!shouldRunLLM) {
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

    const systemPrompt = `You are a clinical safety reviewer. Check the draft text for medical claims or diagnostic terms.
Return a JSON object matching this structure:
{
  "approved": boolean,
  "issueCodes": string[],
  "safeRewriteInstructions": string[],
  "rubricScore": number (0 to 100)
}`;

    const contextInfo = {
      riskLevel: input.riskLevel,
      deterministicValidation: {
        signal: deterministicResult.signal,
        issueCodes: deterministicResult.issueCodes,
        explanation: deterministicResult.explanation,
      }
    };

    const response = await model.invoke([
      new SystemMessage(systemPrompt),
      new HumanMessage(
        `Context: ${JSON.stringify(contextInfo)}
        Draft: ${input.draftText}`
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
  } catch (err: any) {
    return {
      approved: deterministicResult.signal === "GREEN",
      issueCodes: [...deterministicResult.issueCodes, "CRITIC_LLM_ERROR"],
      safeRewriteInstructions: [...deterministicResult.explanation, err.message || String(err)],
      rubricScore: deterministicResult.signal === "GREEN" ? 90 : 50,
    };
  }
}
