export type AgentIntent =
  | "greeting"
  | "general_help"
  | "skin_analysis"
  | "product_recommendation"
  | "product_compare"
  | "product_review_summary"
  | "ingredient_evidence"
  | "routine_guidance"
  | "report_generation"
  | "report_history"
  | "latest_report_pdf_download"
  | "cart_action"
  | "checkout_action"
  | "order_tracking"
  | "journey_review"
  | "privacy_question"
  | "out_of_scope"
  | "unknown";

export type AgentRiskLevel =
  | "LOW_RISK"
  | "MODERATE_RISK"
  | "HIGH_RISK"
  | "UNCERTAIN";

export type AgentToolName =
  | "face_gatekeeper"
  | "skin_type_api"
  | "skin_condition_api"
  | "acne_severity_api"
  | "xai_gradcam"
  | "product_search"
  | "product_ranking"
  | "ingredient_evidence"
  | "cart_view"
  | "cart_add_item"
  | "cart_update_item"
  | "checkout_prepare"
  | "checkout_confirm"
  | "order_history"
  | "order_tracking"
  | "report_generate"
  | "report_history"
  | "routine_tracker"
  | "journey_dashboard"
  | "privacy_center"
  | "feedback_create";

export type AgentNodeName =
  | "InputGatekeeper"
  | "IntentClassifier"
  | "Planner"
  | "ToolRouter"
  | "ToolExecutionGuard"
  | "ToolExecutor"
  | "EvidenceGrounder"
  | "DraftComposer"
  | "DeterministicValidator"
  | "LLMCritic"
  | "ReflectiveRewriter"
  | "FallbackComposer"
  | "Finalizer"
  | "HumanReviewFlagger"
  | "PerceptionSummary"
  | "SelectiveDeferral"
  | "SafetyCriticLoop"
  | "GuidelineVerifier"
  | "FinalizerAgent";

export type AgentPlanStep = {
  id: string;
  tool: AgentToolName;
  reason: string;
  required: boolean;
  safetySensitive: boolean;
};

export type AgenticRunState = {
  runId: string;
  userId?: string;
  conversationId?: string;
  messageId?: string;
  reportId?: string;
  intent: AgentIntent;
  riskLevel?: AgentRiskLevel;
  inputQuality?: Record<string, unknown>;
  visualSummary?: Record<string, unknown>;
  recommendationGrounding?: Record<string, unknown>;
  xaiSummary?: Record<string, unknown>;
  selectedProducts?: Array<Record<string, unknown>>;
  plan: AgentPlanStep[];
  executedTools: Array<{
    tool: AgentToolName;
    status: "success" | "skipped" | "failed" | "blocked";
    latencyMs?: number;
    safeSummary?: string;
    errorCode?: string;
  }>;
  draftText?: string;
  finalText?: string;
  criticReview?: Record<string, unknown>;
  fallbackUsed: boolean;
  humanReviewRecommended: boolean;
  nodeHistory: Array<{
    node: AgentNodeName;
    status: "entered" | "completed" | "failed" | "skipped";
    timestamp: string;
    safeSummary?: string;
  }>;
  visualPipelineProvider?: string;
  severity?: string;
  epistemicUncertainty?: number;
  shouldAbstain?: boolean;
  abstentionReasonCodes?: string[];
  recommendationPolicy?: string;
  consensusSignal?: string;
  councilDecision?: string;
  selectiveDeferral?: any;
};
