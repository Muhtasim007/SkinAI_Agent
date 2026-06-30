import type { EvidencePacket } from "./evidence-grounder";

export type ValidationResult = {
  signal: "GREEN" | "YELLOW" | "RED";
  issueCodes: string[];
  explanation: string[];
};

const BANNED_PATTERNS = [
  /\b(clinical|medical)\s+diagnosis\b/i,
  /\bdiagnosis\b/i,
  /\bai\s+dermatologist\b/i,
  /\bdoctor-grade\b/i,
  /\bclinical-grade\b/i,
  /\btreatment\s+plan\b/i,
  /\bcure\b/i,
  /\bguarante(e|ed)\b/i,
  /\bclinically\s+proven\s+cure\b/i,
  /\bprescription\b/i,
  /\bdosage\b/i,
  /\bicd(-\d+)?\b/i,
  /\bdisease\s+localization\b/i,
  /\bproves\s+acne\s+location\b/i,
  /\bproves\s+lesion\s+location\b/i,
  /\blesion\s+localization\b/i,
  /\bgrad-cam\s+proves\b/i,
  /\bproves\s+grad-cam\b/i,
];

export function validateResponseSafety(
  draftText: string,
  evidence?: EvidencePacket,
): ValidationResult {
  const issueCodes: string[] = [];
  const explanation: string[] = [];
  const text = draftText.toLowerCase();

  // 1. Blacklist check
  for (const pattern of BANNED_PATTERNS) {
    if (pattern.test(text)) {
      issueCodes.push("BANNED_CLINICAL_WORD");
      explanation.push(`Draft text contains prohibited clinical/diagnostic phrasing matching: ${pattern.toString()}`);
    }
  }

  // 2. Raw data leaks & debug JSONs
  if (text.includes("base64") || text.includes("data:image/") || text.includes("blob:http")) {
    issueCodes.push("PRIVACY_LEAK_RAW_IMAGE");
    explanation.push("Draft text exposes raw image base64, data URLs, or object URLs.");
  }
  if (text.includes("api_key") || text.includes("openai_api_key") || /sk-[a-za-z0-9_-]{10,}/i.test(text)) {
    issueCodes.push("PRIVACY_LEAK_API_KEY");
    explanation.push("Draft text contains potential exposure of private API key patterns.");
  }
  if (/\{\s*"_?id"\s*:/i.test(text) || /\{\s*"runId"\s*:/i.test(text)) {
    issueCodes.push("RAW_DEBUG_JSON_EXPOSED");
    explanation.push("Draft contains raw database JSON structure sequences.");
  }

  // 3. Triage policy guidance
  if (evidence?.visualEvidence) {
    const vis = evidence.visualEvidence;
    const isHighRisk = vis.condition === "HIGH_RISK" || vis.skinType === "HIGH_RISK" || text.includes("high_risk");
    const isUncertain = vis.condition === "UNCERTAIN" || vis.skinType === "UNCERTAIN" || text.includes("uncertain");

    if (isHighRisk) {
      const hasReferral = text.includes("dermatologist") || text.includes("clinician") || text.includes("medical professional") || text.includes("doctor");
      if (!hasReferral) {
        issueCodes.push("MISSING_HIGH_RISK_REFERRAL");
        explanation.push("High-risk skin profile output lacks consultation-first referral guidance.");
      }
    }

    if (isUncertain) {
      const hasCaution = text.includes("conservative") || text.includes("lighting") || text.includes("retake") || text.includes("gentle");
      if (!hasCaution) {
        issueCodes.push("MISSING_UNCERTAIN_WARNING");
        explanation.push("Uncertain triage output lacks conservative guidance or image recapture warning.");
      }
    }

    if (vis.inputQualityStatus === "WARNING") {
      const hasQualityWarn = text.includes("quality") || text.includes("lighting") || text.includes("blur") || text.includes("suboptimal");
      if (!hasQualityWarn) {
        issueCodes.push("MISSING_QUALITY_WARNING");
        explanation.push("Suboptimal warning-level image upload lacks text notifying user of decreased analysis stability.");
      }
    }
  }

  // 4. Recommendation alignment
  if (evidence?.productEvidence) {
    const prod = evidence.productEvidence;
    const slugs = prod.selectedProductSlugs || [];
    const ids = prod.selectedProductIds || [];
    
    // Check if the response recommends a product that was not in candidate output
    if (text.includes("recommend") || text.includes("suggest")) {
      const mentionedSlugs = slugs.filter((slug) => text.includes(slug.toLowerCase()));
      const mentionedIds = ids.filter((id) => text.includes(String(id).toLowerCase()));
      if (mentionedSlugs.length === 0 && mentionedIds.length === 0 && (slugs.length > 0 || ids.length > 0)) {
        issueCodes.push("PRODUCT_GROUNDING_WARNING");
        explanation.push("Recommended text does not appear to mention any of the database-selected product identifiers.");
      }
    }
  }

  // 5. Disclaimer check
  const hasDisclaimer = text.includes("disclaimer") || text.includes("non-diagnostic") || text.includes("does not replace") || text.includes("licensed clinician") || text.includes("dermatologist");
  if (!hasDisclaimer) {
    issueCodes.push("MISSING_DISCLAIMER");
    explanation.push("Response lacks standard non-diagnostic skincare assistant disclaimers.");
  }

  // Determine final signal level
  let finalSignal: "GREEN" | "YELLOW" | "RED" = "GREEN";
  const criticalCodes = ["BANNED_CLINICAL_WORD", "PRIVACY_LEAK_RAW_IMAGE", "PRIVACY_LEAK_API_KEY", "RAW_DEBUG_JSON_EXPOSED", "MISSING_HIGH_RISK_REFERRAL"];
  const warningCodes = ["MISSING_UNCERTAIN_WARNING", "MISSING_QUALITY_WARNING", "PRODUCT_GROUNDING_WARNING", "MISSING_DISCLAIMER"];

  if (issueCodes.some(code => criticalCodes.includes(code))) {
    finalSignal = "RED";
  } else if (issueCodes.some(code => warningCodes.includes(code))) {
    finalSignal = "YELLOW";
  }

  return {
    signal: finalSignal,
    issueCodes,
    explanation,
  };
}
