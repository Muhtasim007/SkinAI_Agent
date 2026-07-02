export type AgentToolName =
  | "face_gatekeeper"
  | "image_quality_check"
  | "skin_type_api"
  | "skin_condition_api"
  | "acne_severity_api"
  | "local_visual_service"
  | "product_database_search"
  | "ingredient_evidence_lookup"
  | "guideline_retriever"
  | "similar_case_retriever"
  | "safety_triage"
  | "recommendation_grounder"
  | "cart_action"
  | "report_generator"
  | "xai_generator"
  | "agent_trace_logger"
  | "privacy_guard";

export type AgentToolContract = {
  name: AgentToolName;
  requiredInputs: string[];
  optionalInputs: string[];
  allowedIntents: string[];
  produces: string[];
  timeoutMs: number;
  retryPolicy: "none" | "once" | "safe_fallback";
  privacyLevel:
    | "no_image"
    | "ephemeral_image_buffer"
    | "structured_non_pii";
  blocksFinalResponseOnFailure: boolean;
  patientVisible: boolean;
  expertVisible: boolean;
};

export type ToolUseVerificationResult = {
  passed: boolean;
  violations: Array<{
    code: string;
    toolName: string;
    message: string;
    severity: "info" | "warning" | "error";
  }>;
  verifiedToolCount: number;
  forbiddenToolCount: number;
};
