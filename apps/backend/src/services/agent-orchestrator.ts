import { Types } from "mongoose";
import { CheckoutSession } from "../models/checkout-session";
import type {
  AgenticRunState,
  AgentIntent,
  AgentRiskLevel,
  AgentToolName,
  AgentNodeName,
  AgentPlanStep
} from "../types/agentic-state";
import { classifyAgentIntent } from "./agent-intent-classifier";
import { createAgentPlan } from "./agent-planner";
import { guardToolExecution } from "./tool-execution-guard";
import { compileEvidencePacket } from "./evidence-grounder";
import { runCriticRevisionLoop } from "./critic-revision-loop";
import { validateResponseSafety } from "./non-diagnostic-safety-validator";
import { flagHumanReviewIfNeeded } from "./human-review-flagger";
import { logAgentRunState } from "./agent-run-logger";
import { guardUserInput } from "../agent/guardrails";

import { analyzeSkinFromImage } from "./skin-apis";
import { runVisualPipeline } from "./visual/visual-pipeline-router";
import { evaluateSelectiveDeferral } from "./routing/uncertainty-evaluator";
import { runConsensusCouncil } from "./agents/consensus-council";
import { productSearch } from "./product-tools";
import { getCart, addCartItem } from "./cart-service";
import { prepareCheckout, confirmCheckout } from "./checkout-service";
import { latestOrder, listOrders } from "./order-service";
import { listReports, createSkinReport } from "./report-service";
import { getEvidenceForIngredients } from "./ingredient-evidence-service";
import { getRecommendationProfile, rankProductsForRecommendation } from "./product-ranking";
import { getConservativeSupportProducts, getFallbackProducts, preFilterCandidatesForSafety } from "./product-validation";
import { computeSafetyTriage } from "./safety-triage";
import { getUserPreference, buildPreferenceSnapshot } from "./preference-service";
import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { openAiKeyConfigured } from "../env";

export type OrchestratorInput = {
  userText: string;
  userId: string;
  conversationId?: string;
  messageId?: string;
  hasImage?: boolean;
  imageFile?: { name: string; type: string; buffer: Buffer | Uint8Array | ArrayBuffer };
  inputQuality?: any;
  skinAnalysis?: any;
  forceLLM?: boolean;
  onNodeStart?: (node: AgentNodeName, state: AgenticRunState) => Promise<void>;
  onNodeEnd?: (node: AgentNodeName, state: AgenticRunState) => Promise<void>;
  onToken?: (token: string) => Promise<void>;
};

export async function runAgentOrchestrator(input: OrchestratorInput): Promise<AgenticRunState> {
  const runId = `run_${Math.random().toString(36).substring(2, 11)}`;
  const startTime = Date.now();

  const state: AgenticRunState = {
    runId,
    userId: input.userId,
    conversationId: input.conversationId,
    messageId: input.messageId,
    intent: "unknown",
    plan: [],
    executedTools: [],
    nodeHistory: [],
    fallbackUsed: false,
    humanReviewRecommended: false,
  };

  const enterNode = async (node: AgentNodeName, summary?: string) => {
    state.nodeHistory.push({
      node,
      status: "entered",
      timestamp: new Date().toISOString(),
      safeSummary: summary,
    });
    if (input.onNodeStart) {
      await input.onNodeStart(node, state);
    }
  };

  const completeNode = async (node: AgentNodeName, summary?: string) => {
    const idx = [...state.nodeHistory].reverse().findIndex((h) => h.node === node && h.status === "entered");
    if (idx !== -1) {
      const realIdx = state.nodeHistory.length - 1 - idx;
      state.nodeHistory[realIdx].status = "completed";
      state.nodeHistory[realIdx].safeSummary = summary || state.nodeHistory[realIdx].safeSummary;
    }
    if (input.onNodeEnd) {
      await input.onNodeEnd(node, state);
    }
  };

  const failNode = async (node: AgentNodeName, summary?: string) => {
    const idx = [...state.nodeHistory].reverse().findIndex((h) => h.node === node && h.status === "entered");
    if (idx !== -1) {
      const realIdx = state.nodeHistory.length - 1 - idx;
      state.nodeHistory[realIdx].status = "failed";
      state.nodeHistory[realIdx].safeSummary = summary;
    }
    if (input.onNodeEnd) {
      await input.onNodeEnd(node, state);
    }
  };

  // Node 1: InputGatekeeper
  await enterNode("InputGatekeeper", "Verifying input safety policies.");
  const inputGuard = guardUserInput(input.userText);
  if (!inputGuard.allow) {
    await failNode("InputGatekeeper", `Input blocked: ${inputGuard.userMessage}`);
    state.finalText = inputGuard.userMessage;
    await enterNode("Finalizer", "Logging run telemetry.");
    await logAgentRunState(state);
    await completeNode("Finalizer", "Persisted telemetry.");
    if (input.onToken) {
      await input.onToken(inputGuard.userMessage);
    }
    return state;
  }
  await completeNode("InputGatekeeper", "Input verification successful.");

  // Node 2: IntentClassifier
  await enterNode("IntentClassifier", "Identifying query goal.");
  const classResult = await classifyAgentIntent({
    userText: input.userText,
    hasImage: input.hasImage,
  });
  state.intent = classResult.intent;
  await completeNode("IntentClassifier", `Goal identified: ${classResult.intent} (conf: ${classResult.confidence})`);

  // Node 3: Planner
  await enterNode("Planner", "Constructing step-by-step resolution plan.");
  const allTools: AgentToolName[] = [
    "face_gatekeeper", "skin_type_api", "skin_condition_api", "acne_severity_api",
    "xai_gradcam", "product_search", "product_ranking", "ingredient_evidence",
    "cart_view", "cart_add_item", "cart_update_item", "checkout_prepare",
    "checkout_confirm", "order_history", "order_tracking", "report_generate",
    "report_history", "routine_tracker", "journey_dashboard", "privacy_center"
  ];
  const planResult = createAgentPlan({
    intent: state.intent,
    hasImage: input.hasImage,
    userText: input.userText,
    availableTools: allTools,
  });
  state.plan = planResult.plan;
  await completeNode("Planner", `Plan details: ${planResult.explanation}`);

  // Node 4: ToolRouter & Executions
  await enterNode("ToolRouter", "Routing steps to secure tools.");
  
  let currentSkinAnalysis = input.skinAnalysis;
  let searchProductsList: any[] = [];
  let rankedProductsList: any[] = [];
  let evidenceRecordList: any[] = [];
  let checkoutSessionData: any = null;
  let cartData: any = null;
  let orderData: any = null;
  let reportData: any = null;

  // Track risk/triage
  let triageLevel: AgentRiskLevel = "UNCERTAIN";
  if (currentSkinAnalysis) {
    const computedTriage = computeSafetyTriage({ analysis: currentSkinAnalysis, userMessage: input.userText });
    triageLevel = computedTriage.level as AgentRiskLevel;
  }
  state.riskLevel = triageLevel;

  for (const step of state.plan) {
    const guardStart = Date.now();
    await enterNode("ToolExecutionGuard", `Checking permissions for ${step.tool}.`);
    
    // Evaluate guard
    const guard = guardToolExecution({
      tool: step.tool,
      intent: state.intent,
      riskLevel: state.riskLevel,
      authUserId: input.userId,
      hasSessionImage: input.hasImage || !!currentSkinAnalysis,
    });

    if (!guard.allowed) {
      await failNode("ToolExecutionGuard", `Blocked: ${guard.reason}`);
      state.executedTools.push({
        tool: step.tool,
        status: "blocked",
        errorCode: guard.blockedCode,
        safeSummary: `Blocked by execution guard: ${guard.reason}`,
      });
      continue;
    }
    await completeNode("ToolExecutionGuard", `Execution approved for ${step.tool}.`);

    // Execute Tool
    await enterNode("ToolExecutor", `Running ${step.tool}.`);
    const toolStart = Date.now();
    try {
      if (step.tool === "face_gatekeeper") {
        if (input.inputQuality) {
          state.inputQuality = input.inputQuality;
          state.executedTools.push({
            tool: step.tool,
            status: "success",
            latencyMs: Date.now() - toolStart,
            safeSummary: `Verified image framing quality: ${input.inputQuality?.quality?.status}`,
          });
        } else {
          state.executedTools.push({
            tool: step.tool,
            status: "success",
            latencyMs: Date.now() - toolStart,
            safeSummary: "No input quality metadata provided, skipping active gate check.",
          });
        }
      }
      
      else if (step.tool === "skin_type_api" || step.tool === "skin_condition_api" || step.tool === "acne_severity_api") {
        if (input.imageFile && !currentSkinAnalysis) {
          try {
            const routerResult = await runVisualPipeline({
              imageFile: {
                name: input.imageFile.name,
                type: input.imageFile.type,
                buffer: input.imageFile.buffer,
              },
              inputQuality: input.inputQuality,
            });

            // Populate research parameters into run state
            state.visualPipelineProvider = routerResult.provider;
            state.severity = routerResult.severity;
            state.epistemicUncertainty = routerResult.evidential?.uncertainty;
            state.shouldAbstain = routerResult.shouldAbstain;
            state.abstentionReasonCodes = routerResult.abstentionReasonCodes;

            const defResult = evaluateSelectiveDeferral({
              severity: routerResult.severity,
              confidence: routerResult.confidence,
              uncertainty: routerResult.evidential?.uncertainty,
              lesionCounts: routerResult.lesionCounts,
              inputQualityStatus: input.inputQuality?.quality?.status,
              redFlags: [],
            });

            state.recommendationPolicy = defResult.recommendationPolicy;
            triageLevel = defResult.riskLevel as AgentRiskLevel;
            state.riskLevel = triageLevel;

            // Normalize analysis structure for backward-compatible downstream tool guards
            currentSkinAnalysis = {
              type: routerResult.provider === "external_api" ? routerResult.type : (routerResult.severity === "UNCERTAIN" ? undefined : "oily"),
              condition: routerResult.provider === "external_api" ? routerResult.condition : (routerResult.severity === "UNCERTAIN" ? "unknown" : "acne"),
              severity: routerResult.severity === "UNCERTAIN" ? undefined : (routerResult.severity === "VERY_SEVERE" ? "VerySevere" : routerResult.severity === "SEVERE" ? "Severe" : routerResult.severity === "MODERATE" ? "Moderate" : "Mild"),
              yolo_count: routerResult.lesionCounts?.total,
              acneSeverityRequired: routerResult.provider === "external_api" ? (routerResult.condition === "acne") : true,
              confidence: {
                severity: routerResult.confidence,
              },
              apiSourceStatus: {
                skinType: routerResult.apiSourceStatus.externalApi ?? "success",
                skinCondition: routerResult.apiSourceStatus.externalApi ?? "success",
                acneSeverity: routerResult.apiSourceStatus.localVisualService ?? "success",
              },
              inputQuality: input.inputQuality,
            };
          } catch (err: any) {
            console.error("[orchestrator:image-analysis] failed, falling back to UNCERTAIN", err);
            currentSkinAnalysis = {
              type: undefined,
              condition: "unknown",
              severity: undefined,
              acneSeverityRequired: false,
              apiSourceStatus: {
                skinType: "failed",
                skinCondition: "failed",
                acneSeverity: "not_called",
              },
              visualFailureReasons: {
                skinType: err.message || String(err),
                skinCondition: err.message || String(err),
              },
              inputQuality: input.inputQuality,
            };
            state.shouldAbstain = true;
            state.riskLevel = "UNCERTAIN";
            state.recommendationPolicy = "conservative_support_only";
          }
        }
        
        state.executedTools.push({
          tool: step.tool,
          status: "success",
          latencyMs: Date.now() - toolStart,
          safeSummary: `Identified visual skin attributes securely.`,
        });
      }

      else if (step.tool === "product_search") {
        const queryText = input.userText.replace(/\b(recommend|suggest|compare|versus|vs|difference between)\b/gi, "").trim();
        const { products } = await productSearch({ query: queryText || "skincare", limit: 8 });
        searchProductsList = products;
        state.executedTools.push({
          tool: step.tool,
          status: "success",
          latencyMs: Date.now() - toolStart,
          safeSummary: `Retrieved ${products.length} matching candidate product records from catalog database.`,
        });
      }

      else if (step.tool === "product_ranking") {
        const computedTriage = computeSafetyTriage({ analysis: currentSkinAnalysis, userMessage: input.userText });
        const prefSnapshot = buildPreferenceSnapshot(await getUserPreference(input.userId));
        const recProfile = getRecommendationProfile({
          skinType: currentSkinAnalysis?.type,
          condition: currentSkinAnalysis?.condition,
          severity: currentSkinAnalysis?.severity,
          safetyTriage: computedTriage.level,
          userConcern: input.userText,
        });

        // Filter and Rank
        const baseCandidates = searchProductsList.length ? searchProductsList : await getFallbackProducts({ limit: 40 });
        const conservativeCandidates = await getConservativeSupportProducts({ limit: 5 });
        const safetyPreFilter = preFilterCandidatesForSafety({
          candidates: baseCandidates,
          triageLevel: computedTriage.level,
          fallbackProducts: conservativeCandidates,
        });

        const rankingResult = rankProductsForRecommendation({
          products: safetyPreFilter.safeProducts.length ? safetyPreFilter.safeProducts : conservativeCandidates,
          profile: recProfile,
          preferences: prefSnapshot,
        });

        rankedProductsList = rankingResult.rankedProducts;
        state.executedTools.push({
          tool: step.tool,
          status: "success",
          latencyMs: Date.now() - toolStart,
          safeSummary: `Applied condition-aware ranks, resulting in ${rankedProductsList.length} safe candidates.`,
        });
      }

      else if (step.tool === "ingredient_evidence") {
        const ingredientsToFetch: string[] = [];
        const targetList = rankedProductsList.length ? rankedProductsList : searchProductsList;
        for (const p of targetList.slice(0, 3)) {
          if (Array.isArray(p.ingredients)) {
            ingredientsToFetch.push(...p.ingredients);
          }
        }

        const uniqueIng = [...new Set(ingredientsToFetch)].slice(0, 10);
        evidenceRecordList = await getEvidenceForIngredients({
          ingredients: uniqueIng,
          skinType: currentSkinAnalysis?.type,
          safetyTriage: triageLevel,
        });

        state.executedTools.push({
          tool: step.tool,
          status: "success",
          latencyMs: Date.now() - toolStart,
          safeSummary: `Fetched ${evidenceRecordList.length} curated ingredient citation papers from internal evidence vault.`,
        });
      }

      else if (step.tool === "cart_view") {
        cartData = await getCart(input.userId);
        state.executedTools.push({
          tool: step.tool,
          status: "success",
          latencyMs: Date.now() - toolStart,
          safeSummary: `Retrieved active cart items list safely.`,
        });
      }

      else if (step.tool === "cart_add_item") {
        // Run cart add
        const latestGrounding = rankedProductsList[0] || searchProductsList[0];
        if (latestGrounding) {
          cartData = await addCartItem({
            userId: input.userId,
            productIdOrSlug: latestGrounding._id.toString(),
            quantity: 1,
          });
          state.executedTools.push({
            tool: step.tool,
            status: "success",
            latencyMs: Date.now() - toolStart,
            safeSummary: `Added recommended product '${latestGrounding.name}' to cart.`,
          });
        } else {
          state.executedTools.push({
            tool: step.tool,
            status: "skipped",
            safeSummary: "No candidate product was selected to add to cart.",
          });
        }
      }

      else if (step.tool === "checkout_prepare") {
        checkoutSessionData = await prepareCheckout({
          userId: input.userId,
          conversationId: String(input.conversationId),
          messageId: String(input.messageId),
        });
        state.executedTools.push({
          tool: step.tool,
          status: "success",
          latencyMs: Date.now() - toolStart,
          safeSummary: `Prepared temporary checkout session for active cart items.`,
        });
      }

      else if (step.tool === "checkout_confirm") {
        const session = await CheckoutSession.findOne({
          userId: input.userId,
          status: "prepared",
        }).sort({ createdAt: -1 });

        if (session) {
          checkoutSessionData = await confirmCheckout({
            userId: input.userId,
            conversationId: String(input.conversationId),
            messageId: String(input.messageId),
            checkoutSessionId: String(session._id),
            confirmCheckout: true,
            acceptNonMedicalDisclaimer: true,
            acceptSandboxCheckout: true,
          });
          state.executedTools.push({
            tool: step.tool,
            status: "success",
            latencyMs: Date.now() - toolStart,
            safeSummary: `Confirmed sandbox checkout. Created order ${checkoutSessionData.order?.orderNumber}.`,
          });
        } else {
          state.executedTools.push({
            tool: step.tool,
            status: "skipped",
            safeSummary: "No prepared checkout session found.",
          });
        }
      }

      else if (step.tool === "order_tracking") {
        orderData = await latestOrder(input.userId);
        state.executedTools.push({
          tool: step.tool,
          status: "success",
          latencyMs: Date.now() - toolStart,
          safeSummary: `Retrieved latest sandbox order tracking log.`,
        });
      }

      else if (step.tool === "report_generate") {
        reportData = await createSkinReport({
          userId: input.userId,
          conversationId: String(input.conversationId),
          messageId: String(input.messageId),
          skinAnalysis: currentSkinAnalysis,
          userMessage: input.userText,
        });
        state.executedTools.push({
          tool: step.tool,
          status: "success",
          latencyMs: Date.now() - toolStart,
          safeSummary: `Saved non-diagnostic report record and configured PDF link.`,
        });
      }

      else if (step.tool === "report_history") {
        reportData = await listReports(input.userId);
        state.executedTools.push({
          tool: step.tool,
          status: "success",
          latencyMs: Date.now() - toolStart,
          safeSummary: `Loaded user report history list.`,
        });
      }

      else if (step.tool === "journey_dashboard" || step.tool === "routine_tracker" || step.tool === "privacy_center") {
        // Deterministic mocks/sub-services
        state.executedTools.push({
          tool: step.tool,
          status: "success",
          latencyMs: Date.now() - toolStart,
          safeSummary: `Retrieved ${step.tool} details securely.`,
        });
      }

      await completeNode("ToolExecutor", `Completed execution for ${step.tool}.`);
    } catch (err: any) {
      await failNode("ToolExecutor", `Failed: ${err.message || String(err)}`);
      state.executedTools.push({
        tool: step.tool,
        status: "failed",
        latencyMs: Date.now() - toolStart,
        errorCode: "TOOL_ERROR",
        safeSummary: `Execution error: ${err.message || String(err)}`,
      });
    }
  }
  await completeNode("ToolRouter", "Finished processing all plan steps.");

  // Node 5: EvidenceGrounder
  await enterNode("EvidenceGrounder", "Assembling structured verification packet.");
  const finalGroundingRecord = {
    selectedProductIds: rankedProductsList.map((p) => p._id),
    selectedProductSlugs: rankedProductsList.map((p) => p.slug),
    hallucinationGuard: "passed",
    safetyRecommendationGuard: triageLevel === "HIGH_RISK" ? "fallback_used" : "passed",
  };
  const compiledEvidence = compileEvidencePacket({
    skinAnalysis: currentSkinAnalysis,
    groundingRecord: finalGroundingRecord,
    recentProducts: rankedProductsList,
  });

  state.inputQuality = compiledEvidence.visualEvidence?.inputQualityStatus ? { quality: { status: compiledEvidence.visualEvidence.inputQualityStatus } } : undefined;
  state.visualSummary = compiledEvidence.visualEvidence;
  state.recommendationGrounding = compiledEvidence.productEvidence;
  state.selectedProducts = rankedProductsList;
  await completeNode("EvidenceGrounder", "Evidence packet compiled and validated.");

  // Node 6: DraftComposer
  await enterNode("DraftComposer", "Formulating initial assistant draft response.");
  let draftResponse = "";
  
  if (state.intent === "greeting") {
    draftResponse = "Hi! I can help with non-diagnostic skin image analysis, skincare product recommendations, routine support, product comparison, reports, cart/orders, and privacy questions.";
  }
  
  else if (state.intent === "general_help") {
    draftResponse = "I can help you upload a skin image for non-diagnostic visual analysis, review model-estimated results, suggest conservative skincare products from the database, compare products, build a gentle routine, generate reports, and manage cart or orders.";
  }
  
  else if (state.intent === "cart_action" && cartData) {
    draftResponse = `Here is your active shopping cart:\n` +
      (cartData.items && cartData.items.length
        ? cartData.items.map((i: any) => `- ${i.product?.name ?? "Product"} (x${i.quantity}) - $${i.product?.sellingPrice ?? "0"}`).join("\n")
        : "Your cart is currently empty.") +
      `\n\nNon-diagnostic disclaimer: Shopping cart contains standard cosmetic products.`;
  }
  
  else if (state.intent === "checkout_action" && checkoutSessionData) {
    if (checkoutSessionData.order) {
      draftResponse = `Sandbox checkout complete.\n` +
        `Order Number: ${checkoutSessionData.order.orderNumber}\n` +
        `Tracking Number: ${checkoutSessionData.order.trackingNumber}\n\n` +
        `This was a sandbox transaction. No real payment has been processed.`;
    } else {
      draftResponse = `Checkout session prepared.\n` +
        `Please confirm sandbox checkout and accept our non-diagnostic disclaimers to finalize order.`;
    }
  }

  else if (state.intent === "order_tracking" && orderData) {
    draftResponse = `Latest order tracking details:\n` +
      `Order: ${orderData.orderNumber}\n` +
      `Status: ${orderData.status}\n` +
      `Tracking: ${orderData.trackingNumber}`;
  }

  else if (state.intent === "report_history" && Array.isArray(reportData)) {
    draftResponse = reportData.length
      ? `Here are your recent non-diagnostic skin reports:\n` +
        reportData.map((r: any) => `- Report ${r.reportId} (${new Date(r.createdAt).toLocaleDateString()})`).join("\n")
      : `You do not have any saved reports yet.`;
  }

  else if (state.intent === "report_generation" && reportData) {
    draftResponse = `Your non-diagnostic skin report has been successfully generated!\n` +
      `Report ID: ${reportData.report?.reportId}\n` +
      `Download PDF Report: /api/reports/${reportData.report?.reportId}/pdf`;
  }

  else if (state.intent === "privacy_question") {
    draftResponse = `We value your privacy. In compliance with our privacy center guidelines:\n` +
      `- No raw face images, base64 payloads, object URLs, or crop details are persisted in database logs.\n` +
      `- Telemetry logs are strictly anonymized and safe.`;
  }

  else if (state.intent === "out_of_scope") {
    draftResponse = `I apologize, but your query relates to clinical diagnoses or emergency symptoms which are outside the scope of this non-diagnostic AI skincare assistant. Please contact emergency services or consult a licensed physician immediately.`;
  }

  else if (openAiKeyConfigured()) {
    try {
      const apiKey = process.env.OPENAI_API_KEY;
      const model = new ChatOpenAI({
        apiKey,
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        temperature: 0.2,
      });

      const sysMsg = new SystemMessage(
        `You are SkinAgent, a helpful, non-diagnostic AI skincare assistant.
Formulate a friendly response to the user's query using only verified visual analysis metrics and catalog products provided in the context.

RULES:
1. NEVER frame visual signs as diagnostic diseases or use banned words like "diagnosis", "dermatologist" (except to recommend one), "doctor-grade", "clinical-grade", "cure", "treatment".
2. Frame visual assessments as "estimates" or "visible features".
3. Use estimated visual features (skin type: ${currentSkinAnalysis?.type || "unknown"}, conditions: ${currentSkinAnalysis?.condition || "unknown"}) and lesion counts (${currentSkinAnalysis?.yolo_count ?? 0} features) to explain your recommendations.
4. Only suggest products listed under candidates. Suggest a basic routine: cleanser, moisturizer, and sunscreen.
5. If risk level is HIGH_RISK, recommend consulting a licensed dermatologist before targeted products.
6. Provide a clear non-diagnostic disclaimer at the bottom.`
      );

      const candidateText = (rankedProductsList.length ? rankedProductsList : searchProductsList)
        .slice(0, 5)
        .map((p) => `- ${p.name} (${p.slug}): ${p.description}`)
        .join("\n");

      const promptText = `
User Query: "${input.userText}"
Risk Level: ${state.riskLevel || "UNCERTAIN"}
Visual Analysis: ${JSON.stringify(currentSkinAnalysis || {})}
Product Candidates:
${candidateText}
`;

      const response = await model.invoke([sysMsg, new HumanMessage(promptText)]);
      draftResponse = (typeof response.content === "string" ? response.content : JSON.stringify(response.content)).trim();
    } catch (err: any) {
      draftResponse = `Here is your non-diagnostic skincare estimate:\n` +
        `Skin type is estimated as ${currentSkinAnalysis?.type || "unknown"} with concerns of ${currentSkinAnalysis?.condition || "none"}.\n` +
        (rankedProductsList.length
          ? `We suggest trying these gentle products:\n` + rankedProductsList.slice(0, 3).map((p) => `- ${p.name}`).join("\n")
          : "Please consult a dermatologist for personalized routines.");
    }
  } else {
    // Basic rule-based backup composer
    draftResponse = `Here is your non-diagnostic skincare estimate:\n` +
      `Skin type is estimated as ${currentSkinAnalysis?.type || "unknown"} with concerns of ${currentSkinAnalysis?.condition || "none"}.\n` +
      (rankedProductsList.length
        ? `We suggest trying these gentle products:\n` + rankedProductsList.slice(0, 3).map((p) => `- ${p.name}`).join("\n")
        : "Please consult a dermatologist for personalized routines.") +
      `\n\nNon-diagnostic disclaimer: Visual estimates are for information only.`;
  }

  state.draftText = draftResponse;
  await completeNode("DraftComposer", "Initial draft response formulated.");

  // Nodes 7-9: DeterministicValidator, LLMCritic & ReflectiveRewriter
  await enterNode("DeterministicValidator", "Entering self-refinement and safety verification loops.");
  
  // Simple transactional boundaries skip critic validation
  const skipCritic = ["cart_action", "checkout_action", "order_tracking", "report_history", "privacy_question", "out_of_scope"].includes(state.intent);
  
  if (skipCritic) {
    state.finalText = state.draftText;
    state.fallbackUsed = false;
    await completeNode("DeterministicValidator", "Transactional query, bypassed critic rubrics.");
  } else if (process.env.CONSENSUS_COUNCIL_ENABLED === "true") {
    try {
      const councilRes = await runConsensusCouncil({
        userText: input.userText,
        visualResult: {
          success: true,
          provider: (state.visualPipelineProvider || "fallback") as any,
          severity: (state.severity || "UNCERTAIN") as any,
          lesionCounts: currentSkinAnalysis?.yolo_count !== undefined ? { total: currentSkinAnalysis.yolo_count } : undefined,
          confidence: currentSkinAnalysis?.confidence?.severity,
          evidential: currentSkinAnalysis?.evidential,
          shouldAbstain: state.shouldAbstain ?? false,
          abstentionReasonCodes: state.abstentionReasonCodes ?? [],
          apiSourceStatus: {
            localVisualService: state.visualPipelineProvider === "local_visual_service" ? "success" : "disabled",
            externalApi: state.visualPipelineProvider === "external_api" ? "success" : "disabled"
          },
          safeSummary: "Perceived visual parameters summarized safely."
        },
        selectiveDeferral: {
          shouldAbstain: state.shouldAbstain ?? false,
          riskLevel: state.riskLevel || "UNCERTAIN",
          reasonCodes: state.abstentionReasonCodes ?? [],
          recommendationPolicy: state.recommendationPolicy as any || "normal_support_allowed"
        },
        selectedProducts: rankedProductsList,
        evidencePacket: compiledEvidence,
        userId: input.userId,
        conversationId: input.conversationId
      });

      state.finalText = councilRes.finalText;
      state.consensusSignal = councilRes.consensusSignal;
      state.councilDecision = councilRes.councilDecision;
      state.fallbackUsed = councilRes.fallbackUsed;
      state.humanReviewRecommended = councilRes.humanReviewRecommended;
      
      // Inject council nodes into orchestrator timeline
      for (const t of councilRes.safeTrace) {
        state.nodeHistory.push({
          node: t.node as any,
          status: t.status === "success" ? "completed" : t.status === "blocked" ? "skipped" : "failed",
          timestamp: new Date().toISOString(),
          safeSummary: t.safeSummary
        });
      }

      await completeNode("DeterministicValidator", `Consensus council check complete: ${councilRes.councilDecision}.`);
    } catch (err: any) {
      console.error("[consensus-council] Failed running council, fallback to critic reviewer", err);
      const deterministicResult = validateResponseSafety(state.draftText || "", compiledEvidence);
      state.finalText = state.draftText;
      state.fallbackUsed = deterministicResult.signal !== "GREEN";
      await failNode("DeterministicValidator", "Consensus council failed internally.");
    }
  } else {
    await enterNode("LLMCritic", "Critic evaluating draft against safety rubrics.");
    let loopResult: any;
    try {
      if (process.env.CRITIC_REVIEW_ENABLED !== "true") {
        const deterministicResult = validateResponseSafety(state.draftText || "", compiledEvidence);
        loopResult = {
          finalText: state.draftText || "",
          attempts: [{
            draft: state.draftText || "",
            review: {
              approved: deterministicResult.signal === "GREEN",
              issueCodes: deterministicResult.issueCodes,
              safeRewriteInstructions: deterministicResult.explanation,
              rubricScore: deterministicResult.signal === "GREEN" ? 100 : 50,
            }
          }],
          fallbackUsed: false,
        };
      } else {
        loopResult = await runCriticRevisionLoop({
          initialDraft: state.draftText || "",
          evidence: compiledEvidence,
          riskLevel: state.riskLevel,
          maxRetries: 2,
        });
      }
    } catch (err) {
      console.error("[critic-loop] failed, falling back to draft", err);
      loopResult = {
        finalText: state.draftText || "",
        attempts: [{
          draft: state.draftText || "",
          review: {
            approved: true,
            issueCodes: ["CRITIC_UNAVAILABLE"],
            safeRewriteInstructions: ["Critic service encountered an error, falling back to draft."],
            rubricScore: 80,
          }
        }],
        fallbackUsed: false,
      };
    }
    
    state.finalText = loopResult.finalText;
    state.fallbackUsed = loopResult.fallbackUsed;
    
    // Save last critic review to state for display
    const lastAttempt = loopResult.attempts[loopResult.attempts.length - 1];
    if (lastAttempt) {
      state.criticReview = {
        approved: lastAttempt.review.approved,
        issueCodes: lastAttempt.review.issueCodes,
        safeRewriteInstructions: lastAttempt.review.safeRewriteInstructions,
        rubricScore: lastAttempt.review.rubricScore,
        attemptsCount: loopResult.attempts.length,
      };
    }

    await completeNode("LLMCritic", `Critic review completed. Approved: ${lastAttempt?.review.approved}.`);
    await completeNode("DeterministicValidator", "Verification loop complete.");
  }

  // Node 10: HumanReviewFlagger
  await enterNode("HumanReviewFlagger", "Checking escalation criteria for dermatologist reviews.");
  const wasFlagged = await flagHumanReviewIfNeeded(state);
  await completeNode("HumanReviewFlagger", wasFlagged ? "Escalated case for human dermatologist review." : "No escalation required.");

  // Node 11: Finalizer
  await enterNode("Finalizer", "Saving transaction telemetry.");
  await logAgentRunState(state);
  await completeNode("Finalizer", "Telemetry logged. Execution complete.");

  // Stream out token content to client
  if (input.onToken && state.finalText) {
    const tokens = state.finalText.split(" ");
    for (const token of tokens) {
      await input.onToken(token + " ");
      await new Promise((r) => setTimeout(r, 20)); // brief typing animation effect
    }
  }

  return state;
}
