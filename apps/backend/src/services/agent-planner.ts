import type { AgentIntent, AgentRiskLevel, AgentToolName, AgentPlanStep } from "../types/agentic-state";

export type AgentPlanResult = {
  plan: AgentPlanStep[];
  plannerMode: "deterministic" | "llm_assisted";
  explanation: string;
};

export function createAgentPlan(input: {
  intent: AgentIntent;
  hasImage?: boolean;
  riskLevel?: AgentRiskLevel;
  userText: string;
  availableTools: AgentToolName[];
}): AgentPlanResult {
  const plan: AgentPlanStep[] = [];
  const explanationParts: string[] = [];

  switch (input.intent) {
    case "skin_analysis":
      if (input.hasImage) {
        plan.push({
          id: "step_1_gatekeeper",
          tool: "face_gatekeeper",
          reason: "Verify facial framing, brightness, and resolution triage quality",
          required: true,
          safetySensitive: true,
        });
        plan.push({
          id: "step_2_type",
          tool: "skin_type_api",
          reason: "Estimate overall skin barrier characteristics (e.g., dry, oily)",
          required: true,
          safetySensitive: false,
        });
        plan.push({
          id: "step_3_condition",
          tool: "skin_condition_api",
          reason: "Detect possible visible characteristics and acne severity triage",
          required: true,
          safetySensitive: false,
        });
        plan.push({
          id: "step_4_severity",
          tool: "acne_severity_api",
          reason: "Estimate exact severity scale if visible symptoms are present",
          required: false,
          safetySensitive: false,
        });
        plan.push({
          id: "step_5_search",
          tool: "product_search",
          reason: "Locate products suited for estimated characteristics",
          required: true,
          safetySensitive: false,
        });
        plan.push({
          id: "step_6_rank",
          tool: "product_ranking",
          reason: "Apply condition-aware quota filters and safety checks",
          required: true,
          safetySensitive: true,
        });
        explanationParts.push("Configured full multimodal skin assessment and safety-grounded recommendations pipeline.");
      } else {
        explanationParts.push("Input does not contain an image; prompt user to attach a photo for visual skin analysis.");
      }
      break;

    case "product_recommendation":
      plan.push({
        id: "rec_search",
        tool: "product_search",
        reason: "Search catalog database for skin concerns",
        required: true,
        safetySensitive: false,
      });
      plan.push({
        id: "rec_rank",
        tool: "product_ranking",
        reason: "Rank and filter candidates using user preference profile",
        required: true,
        safetySensitive: true,
      });
      plan.push({
        id: "rec_evidence",
        tool: "ingredient_evidence",
        reason: "Link matching ingredient citations and study summaries",
        required: false,
        safetySensitive: false,
      });
      explanationParts.push("Configured product search, safety-filtered ranking, and ingredient evidence verification.");
      break;

    case "product_compare":
      plan.push({
        id: "comp_search",
        tool: "product_search",
        reason: "Load database product details for compared items",
        required: true,
        safetySensitive: false,
      });
      plan.push({
        id: "comp_rank",
        tool: "product_ranking",
        reason: "Apply comparative safety filters",
        required: false,
        safetySensitive: true,
      });
      explanationParts.push("Configured comparative product loading and safety checks.");
      break;

    case "product_review_summary":
      plan.push({
        id: "rev_search",
        tool: "product_search",
        reason: "Load product details to locate reviews",
        required: true,
        safetySensitive: false,
      });
      explanationParts.push("Configured review retrieval and summary verification.");
      break;

    case "ingredient_evidence":
      plan.push({
        id: "evid_fetch",
        tool: "ingredient_evidence",
        reason: "Retrieve seeded ingredient scientific evidence records",
        required: true,
        safetySensitive: false,
      });
      explanationParts.push("Configured ingredient citation drawer retrieval.");
      break;

    case "report_generation":
      plan.push({
        id: "rep_gen",
        tool: "report_generate",
        reason: "Save non-diagnostic report record and configure PDF URL",
        required: true,
        safetySensitive: true,
      });
      explanationParts.push("Configured skin report generation.");
      break;

    case "report_history":
      plan.push({
        id: "rep_hist",
        tool: "report_history",
        reason: "List saved non-diagnostic analysis history",
        required: true,
        safetySensitive: false,
      });
      explanationParts.push("Configured report history retrieval.");
      break;

    case "latest_report_pdf_download":
      explanationParts.push("Configured latest report PDF retrieval.");
      break;

    case "cart_action":
      if (/\b(add|put|place)\b/.test(input.userText.toLowerCase())) {
        plan.push({
          id: "cart_add",
          tool: "cart_add_item",
          reason: "Request adding recommended product to cart",
          required: true,
          safetySensitive: false,
        });
      } else {
        plan.push({
          id: "cart_view",
          tool: "cart_view",
          reason: "Retrieve active cart items list",
          required: true,
          safetySensitive: false,
        });
      }
      explanationParts.push("Configured cart management pipeline.");
      break;

    case "checkout_action":
      if (/\b(confirm|yes|agree)\b/.test(input.userText.toLowerCase())) {
        plan.push({
          id: "chk_confirm",
          tool: "checkout_confirm",
          reason: "Confirm sandbox transaction parameters",
          required: true,
          safetySensitive: false,
        });
      } else {
        plan.push({
          id: "chk_prepare",
          tool: "checkout_prepare",
          reason: "Prepare temporary checkout session",
          required: true,
          safetySensitive: false,
        });
      }
      explanationParts.push("Configured checkout sequence.");
      break;

    case "order_tracking":
      plan.push({
        id: "ord_track",
        tool: "order_tracking",
        reason: "Fetch status of latest sandbox order",
        required: true,
        safetySensitive: false,
      });
      explanationParts.push("Configured order tracking checks.");
      break;

    case "journey_review":
      plan.push({
        id: "journey_dash",
        tool: "journey_dashboard",
        reason: "Aggregate historical estimated metrics over time",
        required: true,
        safetySensitive: false,
      });
      explanationParts.push("Configured skin journey trends review.");
      break;

    case "privacy_question":
      plan.push({
        id: "priv_center",
        tool: "privacy_center",
        reason: "Retrieve data storage policies and privacy controls",
        required: true,
        safetySensitive: false,
      });
      explanationParts.push("Configured privacy policy check.");
      break;

    default:
      explanationParts.push("No tools required; routing directly to safety-grounded conversational composer.");
      break;
  }

  // Filter out any planned tools that aren't actually supported/available
  const filteredPlan = plan.filter((step) => input.availableTools.includes(step.tool));

  return {
    plan: filteredPlan,
    plannerMode: "deterministic",
    explanation: explanationParts.join(" "),
  };
}
