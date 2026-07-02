import { ChatOpenAI } from "@langchain/openai";
import { DynamicStructuredTool } from "@langchain/core/tools";
import { HumanMessage, AIMessage, ToolMessage, SystemMessage } from "@langchain/core/messages";
import { ChatPromptTemplate, MessagesPlaceholder } from "@langchain/core/prompts";
import { AgentExecutor, createToolCallingAgent } from "langchain/agents";
import { z } from "zod";
import { productCompare, productSearch, reviewSummary } from "../services/product-tools";
import { createEcommerceTools, type ToolContext } from "./ecommerce-tools";
import { createReportTools } from "./report-tools";
import { loadBackendEnv, openAiKeyConfigured, openAiKeyPrefix } from "../env";

export type AgentRunInput = {
  userMessage: string;
  chatHistory: Array<{ role: "user" | "assistant" | "system"; content: string }>;
};

export type AgentRunOutput = {
  text: string;
  suggestedProducts?: string[];
};

export type GroundedRecommendationCandidate = {
  productId: string;
  slug?: string;
  name: string;
  category?: string;
  price?: number;
  safetyProfile?: string;
  description?: string;
  tags?: string[];
  concerns?: string[];
};

export type GroundedRecommendationOutput = {
  selectedProductIdsOrSlugs: string[];
  responseText: string;
  reasons: Record<string, string>;
};

let lastLlmError: string | undefined;

const productSearchTool = new DynamicStructuredTool({
  name: "product_search",
  description:
    "Search products by keyword and filters. Use for skincare/acne requests, category browsing, budget constraints, and latest products.",
  schema: z.object({
    query: z.string().optional(),
    categoryName: z.string().optional(),
    subcategoryName: z.string().optional(),
    minPrice: z.number().optional(),
    maxPrice: z.number().optional(),
    latest: z.boolean().optional(),
    limit: z.number().optional(),
  }),
  func: async (input) => {
    const res = await productSearch(input);
    return JSON.stringify(res);
  },
});

const productCompareTool = new DynamicStructuredTool({
  name: "product_compare",
  description:
    "Compare 2-5 products by slug or id. Use when the user asks to compare or pick the best for a purpose.",
  schema: z.object({
    slugsOrIds: z.array(z.string()),
  }),
  func: async (input) => {
    let items = input.slugsOrIds || [];
    if (items.length > 0) {
      try {
        const { Product } = await import("../models/product");
        const allProducts = await Product.find({ status: true }).select({ _id: 1, name: 1, slug: 1 }).lean();
        const { getMatchScore } = await import("../services/products/product-compare-context-resolver");

        items = items.map((item) => {
          if (/^[0-9a-fA-F]{24}$/.test(item)) return item;
          const exactSlug = allProducts.find(p => p.slug === item);
          if (exactSlug) return item;

          let bestSlug = item;
          let bestScore = 0;
          for (const p of allProducts) {
            const score = getMatchScore(item, p);
            if (score > bestScore) {
              bestScore = score;
              bestSlug = p.slug;
            }
          }
          if (bestScore >= 0.5) {
            return bestSlug;
          }
          return item;
        });
      } catch (err) {
        console.error("Fuzzy resolving slugs in productCompareTool failed:", err);
      }
    }

    if (items.length < 2) {
      return "I need at least two products to compare. Which products would you like me to compare?";
    }
    const res = await productCompare({ slugsOrIds: items });
    if ("error" in res && res.error === "need_at_least_two_products") {
      return "I need at least two products to compare. Which products would you like me to compare?";
    }
    return JSON.stringify(res);
  },
});

const reviewSummaryTool = new DynamicStructuredTool({
  name: "review_summary",
  description:
    "Summarize approved reviews for a product (by slug or id). Use for 'what do reviews say?' and to choose among suggested items.",
  schema: z.object({
    productSlugOrId: z.string().min(1),
    limit: z.number().optional(),
  }),
  func: async (input) => {
    const res = await reviewSummary(input);
    return JSON.stringify(res);
  },
});

export const agentTools = [productSearchTool, productCompareTool, reviewSummaryTool] as const;

export async function createExecutor(ctx?: Partial<ToolContext>) {
  loadBackendEnv();
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not defined");

  const model = new ChatOpenAI({
    apiKey,
    model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
    temperature: 0.2,
  });

  const contextualTools = ctx?.userId
    ? [
        ...createEcommerceTools({
          userId: ctx.userId,
          conversationId: ctx.conversationId,
          messageId: ctx.messageId,
        }),
        ...createReportTools({
          userId: ctx.userId,
          conversationId: ctx.conversationId,
          messageId: ctx.messageId,
        }),
      ]
    : [];
  const tools = [...agentTools, ...contextualTools];

  const agent = await createToolCallingAgent({
    llm: model,
    tools,
    prompt: ChatPromptTemplate.fromMessages([
      ["system", buildSystemPrompt()],
      new MessagesPlaceholder("chat_history"),
      ["human", "{input}"],
      new MessagesPlaceholder("agent_scratchpad"),
    ]),
  });

  return new AgentExecutor({
    agent,
    tools,
    verbose: false,
  });
}

export function getAiRuntimeDiagnostics(input?: { includeKeyPrefix?: boolean }) {
  loadBackendEnv();
  return {
    openaiKeyConfigured: openAiKeyConfigured(),
    openaiKeyPrefix: input?.includeKeyPrefix ? openAiKeyPrefix() : undefined,
    langchainAvailable: true,
    lastLlmError,
    mode: openAiKeyConfigured() ? "llm_available" as const : "fallback_only" as const,
  };
}

export function recordLlmError(error: unknown) {
  lastLlmError = sanitizeLlmError(error);
  return lastLlmError;
}

export function clearLlmError() {
  lastLlmError = undefined;
}

export async function runGroundedRecommendationLLM(input: {
  userMessage: string;
  skinSummary: Record<string, unknown>;
  safetyTriage: Record<string, unknown>;
  recommendationProfile?: Record<string, unknown>;
  preferenceSnapshot?: Record<string, unknown>;
  personalizationExplanation?: string[];
  candidates: GroundedRecommendationCandidate[];
}): Promise<GroundedRecommendationOutput> {
  loadBackendEnv();
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_KEY_MISSING");
  if (!input.candidates.length) throw new Error("NO_SAFE_CANDIDATES");

  const model = new ChatOpenAI({
    apiKey,
    model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
    temperature: 0.1,
  });

  const candidateJson = JSON.stringify(
    input.candidates.map((candidate) => ({
      productId: candidate.productId,
      slug: candidate.slug,
      name: candidate.name,
      category: candidate.category,
      price: candidate.price,
      safetyProfile: candidate.safetyProfile,
      description: candidate.description,
      tags: candidate.tags,
      concerns: candidate.concerns,
    })),
  );

  const response = await model.invoke([
    new SystemMessage(
      [
        "You are a non-diagnostic skincare ecommerce recommendation assistant.",
        "You must select only from the provided database candidate products.",
        "Never invent products, IDs, slugs, ingredients, diagnoses, cures, or treatment claims.",
        "Select products according to the recommendation profile.",
        "Prefer a complete routine: one cleanser, one moisturizer, one sunscreen.",
        "Only select an optional concern-support product if allowed by the recommendation profile.",
        "Do not select duplicate-purpose products unless the user asks.",
        "For HIGH_RISK or UNCERTAIN triage, recommend gentle supportive skincare only and put consultation/conservative guidance first.",
        "For MODERATE_RISK acne, cleanser + moisturizer + sunscreen are core; one gentle acne-support product may be optional.",
        "Avoid recommending the exact same products repeatedly if safe alternatives are available.",
        "Avoid acne-treatment, active, retinol, exfoliant, peel, mask, scrub, acid, pimple-treatment, or strong-active products unless the candidates and triage explicitly allow cautious support.",
        "Return strict JSON only with this shape:",
        "{\"selectedProductIdsOrSlugs\":[\"...\"],\"responseText\":\"...\",\"reasons\":{\"productIdOrSlug\":\"why selected\"}}",
      ].join("\n"),
    ),
    new HumanMessage(
      [
        `User message: ${input.userMessage}`,
        `Skin summary: ${JSON.stringify(input.skinSummary)}`,
        `Safety triage: ${JSON.stringify(input.safetyTriage)}`,
        `Recommendation profile: ${JSON.stringify(input.recommendationProfile ?? {})}`,
        `Optional personalization snapshot: ${JSON.stringify(input.preferenceSnapshot ?? {})}`,
        `Personalization explanation: ${(input.personalizationExplanation ?? []).join("; ") || "none"}`,
        `Safe database candidates: ${candidateJson}`,
        `Select up to ${Number(input.recommendationProfile?.maxProducts ?? 3)} products. Prefer cleanser, moisturizer, and sunscreen in that order when available.`,
      ].join("\n\n"),
    ),
  ]);

  const raw = Array.isArray(response.content)
    ? response.content.map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && "text" in part) {
          return String((part as { text?: unknown }).text ?? "");
        }
        return "";
      }).join("")
    : String(response.content ?? "");
  const parsed = parseGroundedRecommendationJson(raw);
  clearLlmError();
  return parsed;
}

export function buildSystemPrompt() {
  return [
    "You are an ecommerce shopping assistant.",
    "You can search products, compare products, and summarize reviews using tools.",
    "Stay strictly within this platform scope: shopping help only (product discovery, comparison, and review-based guidance).",
    "If the user asks for anything outside this scope, politely refuse and redirect them to shopping-related requests.",
    "When you recommend products, be concise and include product slugs/ids when available.",
    "For add-to-cart, checkout, order tracking, report generation/history/PDF, and feedback, use the available platform tools.",
    "Add-to-cart requires an explicit user request. Checkout confirmation requires explicit acceptance of sandbox checkout and non-medical disclaimer.",
    "Checkout is sandbox only; never ask for cards, CVV, real payment details, or payment processors.",
    "Use non-diagnostic skincare language: estimated, image analysis suggests, model-estimated, and not a medical diagnosis.",
    "If you need more info (budget, size, skin type), ask 1-2 clarifying questions.",
    "Do not invent products; use tools when you need product data.",
  ].join("\n");
}

export async function runAgent(input: AgentRunInput): Promise<AgentRunOutput> {
  const executor = await createExecutor();

  const chat_history: Array<SystemMessage | HumanMessage | AIMessage> = [];
  for (const m of input.chatHistory) {
    if (m.role === "system") chat_history.push(new SystemMessage(m.content));
    if (m.role === "user") chat_history.push(new HumanMessage(m.content));
    if (m.role === "assistant") chat_history.push(new AIMessage(m.content));
  }

  const result = await executor.invoke({ input: input.userMessage, chat_history });
  const text = typeof result.output === "string" ? result.output : JSON.stringify(result.output);
  return { text };
}

function parseGroundedRecommendationJson(raw: string): GroundedRecommendationOutput {
  const trimmed = raw.trim();
  const jsonText =
    trimmed.match(/```(?:json)?\s*([\s\S]*?)```/)?.[1]?.trim() ??
    trimmed.match(/\{[\s\S]*\}/)?.[0] ??
    trimmed;
  let parsed: Partial<GroundedRecommendationOutput>;
  try {
    parsed = JSON.parse(jsonText) as Partial<GroundedRecommendationOutput>;
  } catch {
    throw new Error("LLM_OUTPUT_PARSE_FAILED");
  }
  const selected = Array.isArray(parsed.selectedProductIdsOrSlugs)
    ? parsed.selectedProductIdsOrSlugs.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
  if (!selected.length) throw new Error("LLM_OUTPUT_PARSE_FAILED");
  return {
    selectedProductIdsOrSlugs: selected.slice(0, 3),
    responseText:
      typeof parsed.responseText === "string" && parsed.responseText.trim()
        ? parsed.responseText.trim()
        : "Selected safe, database-grounded skincare support products.",
    reasons:
      parsed.reasons && typeof parsed.reasons === "object" && !Array.isArray(parsed.reasons)
        ? Object.fromEntries(
            Object.entries(parsed.reasons).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
          )
        : {},
  };
}

function sanitizeLlmError(error: unknown) {
  const raw = error instanceof Error ? error.message : String(error);
  return raw
    .replace(/sk-[A-Za-z0-9_-]+/g, "sk-***")
    .replace(/\s+/g, " ")
    .slice(0, 180);
}

export function toLangChainMessages(
  history: Array<{ role: "user" | "assistant" | "system" | "tool"; content: string; toolCallId?: string }>,
) {
  return history.map((m) => {
    switch (m.role) {
      case "system":
        return new SystemMessage(m.content);
      case "user":
        return new HumanMessage(m.content);
      case "assistant":
        return new AIMessage(m.content);
      case "tool":
        return new ToolMessage({ content: m.content, tool_call_id: m.toolCallId || "tool" });
    }
  });
}
