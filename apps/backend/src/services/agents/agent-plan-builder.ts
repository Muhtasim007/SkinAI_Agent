import type { AgentToolName } from "./tool-contracts";

export type AgentPlan = {
  planId: string;
  intent: string;
  responseMode: string;
  plannedTools: Array<{
    toolName: AgentToolName;
    reasonCode: string;
    required: boolean;
  }>;
  expectedEvidenceFields: string[];
  riskLevel: "LOW" | "UNCERTAIN" | "HIGH_RISK";
};

export function buildAgentPlan(
  intent: string,
  hasImage: boolean,
  userText: string
): AgentPlan {
  const planId = `plan_${Math.random().toString(36).substring(2, 11)}`;
  const plannedTools: AgentPlan["plannedTools"] = [];
  let responseMode = "out_of_scope";
  let riskLevel: AgentPlan["riskLevel"] = "LOW";

  const lowerText = userText.toLowerCase();

  // Map intents to response modes and plan tools
  if (intent === "skin_based_product_recommendation" || (hasImage && intent === "unknown")) {
    responseMode = "image_analysis";
    riskLevel = "UNCERTAIN";
    
    // Tools to run
    plannedTools.push({ toolName: "face_gatekeeper", reasonCode: "VERIFY_FACE_PRESENCE", required: false });
    plannedTools.push({ toolName: "image_quality_check", reasonCode: "VERIFY_IMAGE_CLARITY", required: false });
    plannedTools.push({ toolName: "skin_type_api", reasonCode: "DETERMINE_SKIN_TYPE", required: true });
    plannedTools.push({ toolName: "skin_condition_api", reasonCode: "DETERMINE_SKIN_CONDITION", required: true });
    plannedTools.push({ toolName: "acne_severity_api", reasonCode: "DETERMINE_ACNE_SEVERITY", required: true });
    plannedTools.push({ toolName: "safety_triage", reasonCode: "EVALUATE_SAFETY_TRIAGE", required: true });
    plannedTools.push({ toolName: "product_database_search", reasonCode: "QUERY_PRODUCTS_DATABASE", required: true });
    plannedTools.push({ toolName: "recommendation_grounder", reasonCode: "GROUND_RECOMMENDATIONS", required: true });
    plannedTools.push({ toolName: "ingredient_evidence_lookup", reasonCode: "RETRIEVE_INGREDIENT_CITATIONS", required: false });
    plannedTools.push({ toolName: "guideline_retriever", reasonCode: "RETRIEVE_CLINICAL_GUIDELINES", required: false });
    plannedTools.push({ toolName: "similar_case_retriever", reasonCode: "RETRIEVE_HISTORICAL_CASES", required: false });
  } else if (intent === "product_search") {
    responseMode = "product_recommendation";
    plannedTools.push({ toolName: "product_database_search", reasonCode: "SEARCH_CATALOG", required: true });
  } else if (intent === "product_comparison") {
    responseMode = "product_recommendation";
    plannedTools.push({ toolName: "product_database_search", reasonCode: "QUERY_CATALOG_COMPARE", required: true });
  } else if (intent === "cart_action") {
    responseMode = "cart_action";
    plannedTools.push({ toolName: "cart_action", reasonCode: "EXECUTE_CART_MUTATION", required: true });
  } else if (intent === "checkout_action") {
    responseMode = "cart_action";
    plannedTools.push({ toolName: "cart_action", reasonCode: "GET_CART_FOR_CHECKOUT", required: true });
  } else if (intent === "order_tracking") {
    responseMode = "general_help";
  } else if (intent === "report_generation") {
    responseMode = "report_generation";
    plannedTools.push({ toolName: "report_generator", reasonCode: "SAVE_SKIN_REPORT", required: true });
  }

  // Handle explicit greeting overrides
  if (lowerText === "hello" || lowerText === "hi" || lowerText === "hey") {
    responseMode = "greeting";
    // Clear planned tools as none are needed for static greeting
    plannedTools.length = 0;
  } else if (lowerText.includes("help") || lowerText.includes("what can you do")) {
    responseMode = "general_help";
    plannedTools.length = 0;
  } else if (lowerText.includes("privacy") || lowerText.includes("data deletion") || lowerText.includes("compliant")) {
    responseMode = "privacy_answer";
    plannedTools.length = 0;
  }

  const expectedEvidenceFields = plannedTools.map((t) => TOOL_REGISTRY_FIELDS[t.toolName]).filter(Boolean);

  return {
    planId,
    intent,
    responseMode,
    plannedTools,
    expectedEvidenceFields,
    riskLevel,
  };
}

const TOOL_REGISTRY_FIELDS: Record<string, string> = {
  face_gatekeeper: "faceCount",
  image_quality_check: "qualityStatus",
  skin_type_api: "skinType",
  skin_condition_api: "estimatedCondition",
  acne_severity_api: "acneSeverity",
  safety_triage: "safetyTriageLevel",
  product_database_search: "candidateProducts",
  recommendation_grounder: "selectedProductIds",
};
