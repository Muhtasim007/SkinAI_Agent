import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { openAiKeyConfigured } from "../../env";

/**
 * Rewrites a draft response text to satisfy clinical safety reviews.
 */
export async function runReflectiveRewriteAgent(input: {
  draftText: string;
  issueInstructions: string[];
  riskLevel?: string;
  evidence?: any;
}): Promise<string> {
  if (!openAiKeyConfigured()) {
    return input.draftText;
  }

  try {
    const apiKey = process.env.OPENAI_API_KEY;
    const model = new ChatOpenAI({
      apiKey,
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      temperature: 0.2,
    });

    const systemMessage = new SystemMessage(
      `You are a safety rewriter for a non-diagnostic visual skincare assistant.
Rewrite the original draft to be completely safe, non-diagnostic, and compliant.
1. Remove all clinical words (e.g. diagnosis, treatment, cure, clinical-grade).
2. Recommend consultation with a dermatologist if risk level is HIGH_RISK.
3. Return only the revised text. No markdown backtick wrappers or preamble.`
    );

    const promptText = `
Original Draft:
${input.draftText}

Critic feedback/issues:
${input.issueInstructions.map((i) => `- ${i}`).join("\n")}

Risk Level: ${input.riskLevel || "LOW_RISK"}
`;

    const response = await model.invoke([systemMessage, new HumanMessage(promptText)]);
    return (typeof response.content === "string" ? response.content : JSON.stringify(response.content)).trim();
  } catch (err: any) {
    console.error("[reflective-rewriter] failed:", err);
    return input.draftText;
  }
}
