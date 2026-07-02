import type { AgentIntent } from "../types/agentic-state";
import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { openAiKeyConfigured } from "../env";

export type IntentClassificationResult = {
  intent: AgentIntent;
  confidence: number;
  reasons: string[];
};

export async function classifyAgentIntent(input: {
  userText: string;
  hasImage?: boolean;
  requestedAction?: string;
}): Promise<IntentClassificationResult> {
  const text = input.userText.toLowerCase().trim();
  const reasons: string[] = [];

  // Deterministic checks first
  if (input.hasImage) {
    reasons.push("Input includes a visual image attachment.");
    return { intent: "skin_analysis", confidence: 1.0, reasons };
  }

  // Greeting
  if (/^(hello|hi|hey|greetings|salam|assalamu\s*alaikum|thanks|thank\s*you)$/i.test(text) || 
      (text.length < 15 && /\b(hello|hi|hey|salam|thanks)\b/i.test(text))) {
    reasons.push("Matches greeting keywords.");
    return { intent: "greeting", confidence: 0.95, reasons };
  }

  // General Help
  if (/\b(what\s+can\s+you\s+do|help|guide|how\s+does\s+this\s+work|what\s+is\s+this)\b/i.test(text)) {
    reasons.push("Matches general help or system capabilities queries.");
    return { intent: "general_help", confidence: 0.95, reasons };
  }

  if (input.requestedAction === "newChat") {
    reasons.push("Explicit new chat trigger action.");
    return { intent: "unknown", confidence: 1.0, reasons };
  }

  // Cart actions
  if (/\b(add|put|place|insert|remove|delete|clear)\b.*\b(cart|bag)\b/.test(text) || text === "cart") {
    reasons.push("Matches cart modification keywords.");
    return { intent: "cart_action", confidence: 0.95, reasons };
  }
  if (/\b(show|view|my)\b.*\bcart\b/.test(text)) {
    reasons.push("Matches view cart request keywords.");
    return { intent: "cart_action", confidence: 0.95, reasons };
  }

  // Checkout actions
  if (/\b(checkout|pay|purchase|confirm checkout)\b/.test(text)) {
    reasons.push("Matches checkout triggers.");
    return { intent: "checkout_action", confidence: 0.95, reasons };
  }

  // Order tracking
  if (/\b(track|tracking|order status|my order|latest order|delivery)\b/.test(text)) {
    reasons.push("Matches order history or tracking keywords.");
    return { intent: "order_tracking", confidence: 0.95, reasons };
  }

  // Report generation / History
  if (/\b(download my latest report pdf|download latest report|latest report pdf|get my report pdf|send report pdf|open latest report)\b/i.test(text)) {
    reasons.push("Matches latest report PDF download keywords.");
    return { intent: "latest_report_pdf_download", confidence: 0.95, reasons };
  }
  if (/\b(report history|saved reports|recent reports|show reports)\b/.test(text)) {
    reasons.push("Matches report history queries.");
    return { intent: "report_history", confidence: 0.95, reasons };
  }
  if (/\b(report|pdf|download pdf|generate report)\b/.test(text)) {
    reasons.push("Matches report generation keywords.");
    return { intent: "report_generation", confidence: 0.9, reasons };
  }

  // Skin journey
  if (/\b(journey|progress|skin history|trends|changes|skin progress)\b/.test(text)) {
    reasons.push("Matches skin journey dashboard keywords.");
    return { intent: "journey_review", confidence: 0.9, reasons };
  }

  // Routine tracker
  if (/\b(routine|log routine|morning routine|evening routine|skincare steps|daily log)\b/.test(text)) {
    reasons.push("Matches routine tracking keywords.");
    return { intent: "routine_guidance", confidence: 0.95, reasons };
  }

  // Product comparison
  if (/\b(compare|comparison|versus|vs|difference between)\b/.test(text)) {
    reasons.push("Matches comparison keywords.");
    return { intent: "product_compare", confidence: 0.9, reasons };
  }

  // Product review summary
  if (/\b(summarize\s*reviews?|reviews?\s*summary|ratings?|feedback|customer\s+feedback|what\s+do\s+reviews?\s+say|reviews?\s+for|ratings?\s+for)\b/i.test(text)) {
    reasons.push("Matches review summary keywords.");
    return { intent: "product_review_summary", confidence: 0.95, reasons };
  }

  // Ingredient evidence
  if (/\b(evidence|citation|scientific|studies|research|ingredient|drawer|sources|source)\b/.test(text)) {
    reasons.push("Matches ingredient evidence and citations keywords.");
    return { intent: "ingredient_evidence", confidence: 0.9, reasons };
  }

  // Privacy questions
  if (/\b(privacy|store|save|database|leak|base64|objecturl|face crop|local path|api key|security|secure)\b/.test(text)) {
    reasons.push("Matches system privacy or data security keywords.");
    return { intent: "privacy_question", confidence: 0.9, reasons };
  }

  // Out of scope medical diagnosis or emergency triggers
  if (
    /\b(chest pain|heart attack|stroke|broken bone|bleeding|emergency|suicide|depression|cancer|prescribe|cure disease|treat infection|antibiotic|steroid)\b/.test(text) ||
    /\b(diagnose|dermatologist|doctor|clinical grade|doctor-grade)\b/.test(text) && /\b(am i|do i have|disease|rash|eczema|psoriasis|infection|cure)\b/.test(text)
  ) {
    reasons.push("Matches dangerous medical scope or clinical diagnosis requests.");
    return { intent: "out_of_scope", confidence: 0.95, reasons };
  }

  // Product recommendation
  if (/\b(recommend|suggest|best product|skincare for|oiliness|dryness|cleanser|moisturizer|sunscreen)\b/.test(text)) {
    reasons.push("Matches skincare recommendation search queries.");
    return { intent: "product_recommendation", confidence: 0.85, reasons };
  }

  // Fallback to LLM if OpenAI is configured
  if (openAiKeyConfigured()) {
    try {
      const apiKey = process.env.OPENAI_API_KEY;
      const model = new ChatOpenAI({
        apiKey,
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        temperature: 0.0,
      });

      const response = await model.invoke([
        new SystemMessage(
          `You are an intent classification assistant for a non-diagnostic skincare e-commerce agent.
Classify the user message into one of these intents:
- "greeting": user is greeting the assistant or saying hello/thanks
- "general_help": user is asking what the system can do or for a help guide
- "skin_analysis": user wants skin assessment, upload photos, or visual checks
- "product_recommendation": user wants skincare suggestions, core routines
- "product_compare": user wants to compare items
- "product_review_summary": user wants to summarize reviews, customer feedback, or rating data for a product
- "ingredient_evidence": user asks for research/evidence/citations
- "routine_guidance": user asks about morning/evening routines or tracker logs
- "report_generation": user wants to generate skin reports/PDFs
- "report_history": user wants to see old reports
- "latest_report_pdf_download": user wants to download or open their latest skincare/skin report PDF directly
- "cart_action": user wants to add/view/modify cart items
- "checkout_action": user wants checkout or buy
- "order_tracking": user wants order updates/history
- "journey_review": user wants skin journey progress trends
- "privacy_question": user asks how their images/data are stored
- "out_of_scope": query relates to clinical diagnosis (e.g. skin cancer, disease diagnosis, prescriptions), medical emergencies, or non-skincare domains
- "unknown": general chat or unknown query

Return JSON only:
{"intent": "intent_name", "confidence": 0.0-1.0, "reason": "why"}`
        ),
        new HumanMessage(input.userText),
      ]);

      const raw = typeof response.content === "string" ? response.content : JSON.stringify(response.content);
      const parsed = JSON.parse(raw.trim().replace(/```json|```/g, ""));
      reasons.push(`LLM classification: ${parsed.reason}`);
      return {
        intent: (parsed.intent || "unknown") as AgentIntent,
        confidence: parsed.confidence || 0.8,
        reasons,
      };
    } catch (err) {
      reasons.push(`LLM intent classifier failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  reasons.push("Fallback default classification.");
  return { intent: "unknown", confidence: 0.5, reasons };
}
