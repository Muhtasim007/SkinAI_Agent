import type { AgentIntent, AgentRiskLevel, AgentToolName } from "../types/agentic-state";

export type GuardResult = {
  allowed: boolean;
  reason: string;
  blockedCode?: string;
};

export function guardToolExecution(input: {
  tool: AgentToolName;
  intent: AgentIntent;
  riskLevel?: AgentRiskLevel;
  authUserId?: string;
  userRole?: string;
  ownsResource?: boolean;
  hasSessionImage?: boolean;
  requestedPayload?: Record<string, unknown>;
}): GuardResult {
  // 1. Authentication Check
  const protectedTools: AgentToolName[] = [
    "cart_view",
    "cart_add_item",
    "cart_update_item",
    "checkout_prepare",
    "checkout_confirm",
    "order_history",
    "order_tracking",
    "report_generate",
    "report_history",
    "routine_tracker",
    "journey_dashboard",
    "privacy_center",
    "feedback_create",
  ];

  if (protectedTools.includes(input.tool) && !input.authUserId) {
    return {
      allowed: false,
      reason: `Tool '${input.tool}' requires authenticated session.`,
      blockedCode: "AUTH_REQUIRED",
    };
  }

  // 2. Resource Ownership
  if (protectedTools.includes(input.tool) && input.ownsResource === false) {
    return {
      allowed: false,
      reason: `User is not authorized to access the requested resource for tool '${input.tool}'.`,
      blockedCode: "FORBIDDEN_RESOURCE",
    };
  }

  // 3. XAI Visual Explanation Constraint
  if (input.tool === "xai_gradcam" && !input.hasSessionImage) {
    return {
      allowed: false,
      reason: "Visual XAI explanations are session-only and require a current uploaded image.",
      blockedCode: "XAI_REQUIRES_IMAGE",
    };
  }

  // 4. Role Gating (Admin Tools)
  const adminTools: AgentToolName[] = []; // In our definitions, admin endpoints are routed through normal Hono routes, but just in case:
  if (input.tool === "feedback_create" && input.userRole !== "admin" && input.intent === "out_of_scope") {
    // If it attempts to log feedback for out of scope
  }

  // 5. Active Ingredients/Strong Recommender Constraints
  if (input.tool === "product_ranking" && input.riskLevel === "HIGH_RISK") {
    const payload = input.requestedPayload || {};
    const containsExfoliants = Array.isArray(payload.categories) && 
      payload.categories.some((c: string) => ["exfoliant", "peel", "retinol"].includes(c));
    if (containsExfoliants) {
      return {
        allowed: false,
        reason: "Active chemical exfoliants and retinoids are blocked for HIGH_RISK skin profiles under the safety policy.",
        blockedCode: "ACTIVE_INGREDIENT_BLOCKED",
      };
    }
  }

  // 6. Privacy: Prevent raw inputs/base64 logging
  if (input.requestedPayload) {
    const p = input.requestedPayload;
    if (p.file || p.base64 || p.rawImage || p.objectUrl) {
      return {
        allowed: false,
        reason: "Tool payload contains raw image, base64 data, or object URL references, violating database privacy policy.",
        blockedCode: "PRIVACY_LEAK_PREVENTED",
      };
    }
  }

  return { allowed: true, reason: "Tool guard validation successful." };
}
