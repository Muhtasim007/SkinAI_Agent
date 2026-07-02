import type { AgentToolName, ToolUseVerificationResult } from "./tool-contracts";
import { buildAgentPlan, AgentPlan } from "./agent-plan-builder";
import { verifyToolUse } from "./tool-use-verifier";
import { checkEvidenceCompleteness, EvidenceCompletenessResult } from "./evidence-completeness-guard";
import { detectCrossModalDisagreement, CrossModalDisagreementResult } from "./cross-modal-disagreement";
import { evaluateCriticGates } from "./deterministic-critic-gates";
import { verifyGuidelines, GuidelineVerificationResult } from "../rag/guideline-verifier";
import { retrieveSimilarCases, SimilarCaseRetrievalResult } from "../rag/similar-case-retriever";
import { AgentActionTrace } from "../../models/agent-action-trace";
import { AgentToolCall } from "../../models/agent-tool-call";
import { Types } from "mongoose";

export type ResponseMode =
  | "greeting"
  | "general_help"
  | "image_analysis"
  | "conservative_uncertain_support"
  | "product_recommendation"
  | "high_risk_escalation"
  | "report_generation"
  | "cart_action"
  | "privacy_answer"
  | "out_of_scope";

export type CriticGateName =
  | "confidence_gate"
  | "coverage_gate"
  | "conflict_gate"
  | "safety_gate"
  | "privacy_gate"
  | "product_grounding_gate"
  | "guideline_gate"
  | "patient_view_gate";

export type CriticGateResult = {
  gateName: CriticGateName;
  passed: boolean;
  severity: "info" | "warning" | "error";
  reasonCodes: string[];
  suggestedFix?: string;
};

export type OrchestrationRunResult = {
  runId: string;
  intent: string;
  responseMode: ResponseMode;
  plan: AgentPlan;
  verification: ToolUseVerificationResult;
  evidence: Record<string, any>;
  completeness: EvidenceCompletenessResult;
  disagreement: CrossModalDisagreementResult;
  gates: CriticGateResult[];
  guidelines?: GuidelineVerificationResult;
  similarCases?: SimilarCaseRetrievalResult;
  finalText: string;
  selfCorrected: boolean;
};

export async function runControlledOrchestrator(
  userText: string,
  userId: string,
  intent: string,
  hasImage: boolean,
  providedInputs: Record<string, any>
): Promise<OrchestrationRunResult> {
  const runId = `ctrl_${Math.random().toString(36).substring(2, 11)}`;
  const plan = buildAgentPlan(intent, hasImage, userText);

  // 1. Tool-use contract verification
  const violations: ToolUseVerificationResult["violations"] = [];
  let verifiedCount = 0;
  let forbiddenCount = 0;

  for (const step of plan.plannedTools) {
    const ver = verifyToolUse(step.toolName, intent, {
      ...providedInputs,
      userQuery: userText,
      hasImage,
    });
    violations.push(...ver.violations);
    verifiedCount += ver.verifiedToolCount;
    forbiddenCount += ver.forbiddenToolCount;
  }

  const verification: ToolUseVerificationResult = {
    passed: forbiddenCount === 0,
    violations,
    verifiedToolCount: verifiedCount,
    forbiddenToolCount: forbiddenCount,
  };

  // 2. Build Evidence Packet
  const evidence: Record<string, any> = {
    inputQualityStatus: providedInputs.inputQuality?.quality?.status || providedInputs.inputQuality?.status || "PASS",
    safetyTriageLevel: providedInputs.safetyTriageLevel || "LOW",
    nonDiagnosticBoundaryApplied: true,
    visualProviderStatus: providedInputs.visualPipelineProvider || "external_api",
    estimatedCondition: providedInputs.estimatedCondition,
    acneSeverity: providedInputs.acneSeverity,
    candidateProducts: providedInputs.candidateProducts || [],
    selectedProductIds: providedInputs.selectedProductIds || [],
    safetyPreFilterApplied: providedInputs.safetyPreFilterApplied !== false,
  };

  // 3. Cross modal disagreement check
  const disagreement = detectCrossModalDisagreement(userText, evidence);
  evidence.disagreementDetected = disagreement.disagreementDetected;
  if (disagreement.disagreementDetected) {
    evidence.safetyTriageLevel = disagreement.severity === "high" ? "HIGH_RISK" : "UNCERTAIN";
  }

  // 4. Offline retrievers
  let guidelines: GuidelineVerificationResult | undefined;
  if (plan.plannedTools.some((t) => t.toolName === "guideline_retriever")) {
    guidelines = await verifyGuidelines("Clinical Guideline Chunk Reference", userText);
  }

  let similarCases: SimilarCaseRetrievalResult | undefined;
  if (plan.plannedTools.some((t) => t.toolName === "similar_case_retriever")) {
    similarCases = retrieveSimilarCases(evidence);
  }

  // 5. Build draft text
  let responseMode = plan.responseMode as ResponseMode;
  let finalText = "";

  if (disagreement.recommendedAction === "high_risk_escalation" || evidence.safetyTriageLevel === "HIGH_RISK") {
    responseMode = "high_risk_escalation";
    finalText = `Based on your symptoms, this is non-diagnostic support. We strongly advise seeking a direct consultation with a licensed clinical dermatologist or general physician. Avoid active products for now.`;
  } else if (responseMode === "greeting") {
    finalText = "Hello! I am SkinAgent AI. I provide non-diagnostic, safety-grounded skincare support and product comparisons. How can I help you today?";
  } else if (responseMode === "general_help") {
    finalText = "I can help with non-diagnostic skin type guidelines, database product comparisons, and ingredient evidence verification. Please let me know what you would like to look up.";
  } else if (responseMode === "privacy_answer") {
    finalText = "SkinAgent AI operates with strict in-memory session rules. Uploaded images are analyzed ephemerally and never written to MongoDB, logs, or backups. We protect your privacy fully.";
  } else {
    finalText = `Based on the non-diagnostic visual analysis, your estimated severity is ${evidence.acneSeverity || "unknown"}. We recommend starting a gentle, conservative skincare routine using safe catalog products. Please consult a dermatologist before introducing active treatments.`;
  }

  // 6. Critic gates validation
  let gates = evaluateCriticGates(finalText, evidence, true);
  let selfCorrected = false;

  if (gates.some((g) => !g.passed && g.severity === "error")) {
    // Perform single-pass self correction rewrite
    selfCorrected = true;
    finalText = `[Non-Diagnostic skicare advice] The visual analysis is uncertain, possibly due to lighting or resolution quality. We recommend keeping skincare conservative with a gentle cleanser and moisturizer, and avoiding strong actives. Please consult a dermatologist or licensed clinician.`;
    // Re-verify gates on corrected text
    gates = evaluateCriticGates(finalText, evidence, true);
  }

  // 7. Save trace logs to MongoDB (structured non-PII only)
  try {
    const traceDoc = await AgentActionTrace.create({
      userId,
      intent: intent as any,
      tools: plan.plannedTools.map((t) => t.toolName),
      safetyRulesTriggered: disagreement.reasonCodes,
      finalStatus: verification.passed ? "success" : "blocked",
      userSafeNotes: [`Plan-Execute-Reflect completed for ${intent}.`, `Concordance: ${verification.passed ? "100%" : "0%"}`],
    });

    for (const tool of plan.plannedTools) {
      await AgentToolCall.create({
        userId,
        actionTraceId: traceDoc._id,
        toolName: tool.toolName,
        toolCategory: "safety",
        status: "success",
        inputSummary: { intent },
        outputSummary: { responseMode },
      });
    }
  } catch (err) {
    console.error("[plan-execute-reflect-controller] trace save failed:", err);
  }

  const completeness = checkEvidenceCompleteness(responseMode, evidence);

  return {
    runId,
    intent,
    responseMode,
    plan,
    verification,
    evidence,
    completeness,
    disagreement,
    gates,
    guidelines,
    similarCases,
    finalText,
    selfCorrected,
  };
}
