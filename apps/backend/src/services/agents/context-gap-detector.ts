import type { SkinSupportContext } from "./patient-context-schema";

export type ContextGapResult = {
  hasGaps: boolean;
  missingField?: keyof SkinSupportContext;
  suggestedQuestion?: string;
};

export function detectContextGaps(
  userText: string,
  context: SkinSupportContext,
  intent: string
): ContextGapResult {
  const lowerText = userText.toLowerCase();

  // If intent is greeting, general help, or cart action, do not prompt for context
  if (
    intent === "unknown" &&
    (lowerText === "hello" || lowerText === "hi" || lowerText === "hey" || lowerText.includes("help") || lowerText.includes("what can you do"))
  ) {
    return { hasGaps: false };
  }
  if (intent === "cart_action" || intent === "checkout_action" || intent === "order_tracking" || intent === "privacy_center") {
    return { hasGaps: false };
  }

  // 1. Irritation Check
  if (context.irritationOrBurning === undefined) {
    return {
      hasGaps: true,
      missingField: "irritationOrBurning",
      suggestedQuestion: "Before we discuss routines, are you currently experiencing any skin irritation, burning, or redness?",
    };
  }

  // 2. Pregnancy/Breastfeeding Check for Retinoids/actives
  const asksForRetinoids = /\b(retinol|tretinoin|retin|differin|adapalene|peel|salicylic)\b/.test(
    lowerText
  );
  if (asksForRetinoids && context.pregnancyOrBreastfeeding === undefined) {
    return {
      hasGaps: true,
      missingField: "pregnancyOrBreastfeeding",
      suggestedQuestion: "Since you asked about strong active retinoids, could you let me know if you are pregnant or breastfeeding?",
    };
  }

  // 3. Allergies Check
  if (!context.knownAllergies || context.knownAllergies.length === 0) {
    return {
      hasGaps: true,
      missingField: "knownAllergies",
      suggestedQuestion: "Do you have any known allergies to skincare ingredients or cosmetics?",
    };
  }

  return { hasGaps: false };
}
