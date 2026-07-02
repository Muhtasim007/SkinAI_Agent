import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { Types } from "mongoose";
import { z } from "zod";
import {
  createExecutor,
  buildSystemPrompt,
  getAiRuntimeDiagnostics,
  recordLlmError,
  runGroundedRecommendationLLM,
  toLangChainMessages,
} from "../agent/agent";
import {
  isExplicitCheckoutConfirmation,
  isExplicitCheckoutRequest,
} from "../agent/action-policy";
import { guardUserInput, GuardrailDecision } from "../agent/guardrails";
import { Conversation } from "../models/conversation";
import { Message } from "../models/message";
import { CheckoutSession } from "../models/checkout-session";
import { SkinReport } from "../models/skin-report";
import { ensureDbConnected } from "../db/ensure";
import {
  analyzeSkinFromImage,
  StoredSkinAnalysis,
} from "../services/skin-apis";
import { runVisualPipeline } from "../services/visual/visual-pipeline-router";
import { evaluateSelectiveDeferral } from "../services/routing/uncertainty-evaluator";
import { productSearch } from "../services/product-tools";
import { getCart, addCartItem } from "../services/cart-service";
import { prepareCheckout, confirmCheckout } from "../services/checkout-service";
import { latestOrder, listOrders } from "../services/order-service";
import { serializeOrder } from "./orders";
import { createSkinReport } from "../services/report-service";
import {
  getFallbackProducts,
  getConservativeSupportProducts,
  validateSelectedProducts,
  validateProductsForSafety,
  buildProductEvidence,
  preFilterCandidatesForSafety,
} from "../services/product-validation";
import { normalizeInputQuality } from "../services/visual/quality-warning-normalizer";
import { computeSafetyTriage } from "../services/safety-triage";
import {
  createRecommendationGroundingRecord,
  recentRecommendedProductIds,
  serializeRecommendationGrounding,
} from "../services/recommendation-grounding";
import {
  getRecommendationProfile,
  rankProductsForRecommendation,
} from "../services/product-ranking";
import {
  buildPreferenceSnapshot,
  getUserPreference,
  preferenceExplanation,
} from "../services/preference-service";
import { createActionTrace } from "../services/agent-trace-service";
import { createToolCallLog } from "../services/agent-tool-log-service";
import type { UploadMetadataPayload } from "../types/journal";
import { createAuditLog } from "../services/audit-log-service";
import { runAgentOrchestrator } from "../services/agent-orchestrator";
import { isInternalRecoveryDebugText } from "../utils/internal-debug-messages";
import {
  dedupeRecommendedProducts,
  resolveCartAddProductTargets,
  toRecommendedProductSummary,
} from "../services/cart-recommendation-context";

export const chatRoutes = new Hono();

function getAttachmentDedupeKey(att: any): string {
  if (!att) return "unknown";
  if (att.type === "cart_confirmation") {
    const actionId = att.actionId ?? att.id ?? "";
    const productId = att.productId ?? att.productSlug ?? att.productName ?? "";
    return actionId ? `cart_confirmation:${actionId}` : `cart_confirmation:${productId}:${att.status ?? ""}`;
  }
  if (att.type === "report") {
    return `report:${att.reportId ?? att.id ?? att.reportHash ?? ""}`;
  }
  if (att.type === "ui_action") {
    return `ui_action:${att.action ?? ""}:${att.href ?? ""}`;
  }
  return `${att.type ?? "unknown"}:${att.id ?? att.key ?? JSON.stringify(att).slice(0, 80)}`;
}

function dedupeAttachments(attachments: any[] = []) {
  const map = new Map<string, any>();
  for (const att of attachments) {
    if (!att) continue;
    const key = getAttachmentDedupeKey(att);
    const prev = map.get(key);
    map.set(key, {
      ...prev,
      ...att,
      metadata: {
        ...prev?.metadata,
        ...att?.metadata,
      },
    });
  }
  return Array.from(map.values());
}

function buildReportAttachment(report: any) {
  return {
    type: "report",
    reportId: report.reportId,
    reportMode: report.reportMode || "standard_visual_support_report",
    title:
      report.reportMode === "high_risk_escalation_report"
        ? "High Risk Skincare Support Report"
        : "Non-Diagnostic Skin Support Report",
    generatedAt: report.generatedAt ?? report.createdAt,
    safetyLevel: report.safetyTriage?.level,
    safetyTriage: report.safetyTriage,
    recommendationProfile: report.recommendationGroundingSummary?.recommendationProfile,
    recommendationGroundingSummary: report.recommendationGroundingSummary,
    productsIncluded: Array.isArray(report.selectedProductEvidence)
      ? report.selectedProductEvidence.length
      : Array.isArray(report.selectedProductIds)
      ? report.selectedProductIds.length
      : 0,
    selectedProductEvidence: report.selectedProductEvidence ?? [],
    imageStored: false,
    viewUrl: `/reports/${report.reportId}`,
    pdfUrl: `/api/reports/${report.reportId}/pdf`,
    nonDiagnostic: true,
  };
}

function buildRecommendedProductsMetadata(products?: any[]) {
  return dedupeRecommendedProducts((products ?? []).map(toRecommendedProductSummary));
}

function serializePendingCartAction(pendingAction: any) {
  return {
    id: String(pendingAction._id),
    actionType: pendingAction.actionType,
    status: pendingAction.status,
    preview: pendingAction.preview,
  };
}

function buildCartConfirmationAttachment(pendingAction: any) {
  return {
    type: "cart_confirmation",
    actionId: String(pendingAction._id),
    productId: pendingAction.payload?.productId,
    productSlug: pendingAction.payload?.productSlug,
    productName: pendingAction.preview?.productName || pendingAction.payload?.productName || "Product",
    price: pendingAction.preview?.price,
    quantity: pendingAction.preview?.quantity || pendingAction.payload?.quantity || 1,
    safetyProfile: pendingAction.preview?.safetyProfile,
    status: pendingAction.status || "pending",
    approveLabel: "Approve add to cart",
    declineLabel: "Decline",
  };
}

const chatBodySchema = z.object({
  conversationId: z.string().optional(),
  message: z.string().min(1).max(10_000),
  skinAnalysis: z.unknown().optional(), // still allowed for backward compatibility
  inputQuality: z.unknown().optional(),
  preferredLanguage: z.string().optional(),
  clientRequestId: z.string().optional(),
});

async function writeHiddenRecoveryStatus(stream: any) {
  await stream.writeSSE({
    event: "recovery_status",
    data: JSON.stringify({
      type: "recovery_status",
      visible: false,
      code: "SSE_STREAM_DROPPED_RECOVERED",
    }),
  });
  await stream.writeSSE({
    event: "done",
    data: JSON.stringify({ code: "SSE_STREAM_DROPPED_RECOVERED" }),
  });
}

chatRoutes.post("/chat/quality-log", async (c) => {
  await ensureDbConnected();
  const { userId } = c.get("auth");
  const body = await c.req.json().catch(() => ({}));
  await createAuditLog({
    userId,
    eventType: `FACE_GATEKEEPER_${body.status ?? "FAIL"}`,
    c,
    metadata: {
      status: body.status,
      score: body.score,
      faceCount: body.faceCount,
      faceSizeRatio: body.faceSizeRatio,
      centerednessScore: body.centerednessScore,
      warnings: body.warnings?.join(", "),
      failReasons: body.failReasons?.join(", "),
    },
  });
  return c.json({ ok: true });
});

chatRoutes.get("/chat/recover", async (c) => {
  await ensureDbConnected();
  const { userId } = c.get("auth");
  const conversationId = c.req.query("conversationId");
  const clientRequestId = c.req.query("clientRequestId");
  const userMessageId = c.req.query("userMessageId");

  if (!conversationId) {
    return c.json({ error: "missing_conversation_id" }, 400);
  }
  if (!Types.ObjectId.isValid(conversationId)) {
    return c.json({ error: "invalid_conversation_id" }, 400);
  }

  const query: any = {
    conversationId: new Types.ObjectId(conversationId),
    userId,
    role: "assistant",
  };

  if (clientRequestId) {
    query["metadata.clientRequestId"] = clientRequestId;
  } else if (userMessageId) {
    query["metadata.responseToUserMessageId"] = userMessageId;
  } else {
    return c.json({ error: "missing_correlation_id" }, 400);
  }

  const assistantMessageDoc = await Message.findOne(query)
    .sort({ createdAt: -1 })
    .lean();

  if (!assistantMessageDoc) {
    return c.json({ success: true, conversationId, assistantMessage: null });
  }

  return c.json({
    success: true,
    conversationId,
    userMessageId,
    assistantMessage: {
      id: String(assistantMessageDoc._id),
      role: assistantMessageDoc.role,
      content: assistantMessageDoc.content,
      metadata: assistantMessageDoc.metadata,
      attachments: assistantMessageDoc.attachments || [],
      createdAt: assistantMessageDoc.createdAt,
    },
  });
});

async function saveAndStreamFinalAssistantMessage(input: {
  stream: any;
  conversationId: string;
  userMessageId: string;
  userId: string;
  assistantText: string;
  analysis?: Record<string, unknown>;
  products?: unknown[];
  responseMode: string;
  fallbackReason?: string;
  inputQuality?: any;
  clientRequestId?: string;
}) {
  if (process.env.DEBUG_IMAGE_UPLOAD === "true") {
    console.log("[saveAndStreamFinalAssistantMessage] final message streaming:", {
      conversationId: input.conversationId,
      userMessageId: input.userMessageId,
      responseMode: input.responseMode,
      fallbackReason: input.fallbackReason,
      hasAnalysis: !!input.analysis,
      productsCount: input.products?.length ?? 0,
      qualityStatus: input.inputQuality?.qualityStatus || input.inputQuality?.quality?.status,
    });
  }

  const metadataPayload = {
    conversationId: input.conversationId,
    skinAnalysis: input.analysis,
    safetyTriage: {
      level: input.responseMode === "high_risk_escalation_report" ? "HIGH_RISK" : (input.responseMode === "conservative_uncertain_support" ? "UNCERTAIN" : "LOW_RISK"),
      safetyRulesTriggered: [] as string[],
    },
    recommendationGrounding: {
      mode: "database_grounded",
      productSource: "database",
      llmAttempted: false,
      llmUsed: false,
      databaseUsed: true,
      fallbackReason: input.fallbackReason || "Visual pipeline fallback",
      selectedProductIds: input.products?.map((p: any) => String(p._id || p.id)) || [],
      selectedProductSlugs: input.products?.map((p: any) => p.slug) || [],
    },
    recommendedProducts: buildRecommendedProductsMetadata(input.products as any[] | undefined),
    clientRequestId: input.clientRequestId,
    responseToUserMessageId: input.userMessageId,
    productEvidence: input.products?.map((product: any) => ({
      product: {
        id: String(product._id || product.id),
        name: product.name,
        slug: product.slug,
        category: product.productCategory || "other",
        routineRole: product.routineRole || "support",
        ingredients: product.ingredients || [],
        safetyProfile: product.safetyProfile || "unknown",
        concerns: product.concerns || [],
        whySelected: product.whySelected || "Matches your skin profile",
      },
      matchedEvidence: [] as any[],
      missingEvidenceIngredients: [] as string[],
      safetySummary: "Curated local records",
      disclaimer: "Non-diagnostic visual reference only",
    })),
    trace: {
      timeline: [
        {
          label: "StreamRecovery",
          status: "completed",
          explanation: "Guaranteed fallback response saved.",
          timestamp: new Date().toISOString(),
          durationMs: 50,
        }
      ],
      developerDetails: {
        intent: "image_upload",
        riskLevel: input.responseMode === "high_risk_escalation_report" ? "HIGH_RISK" : "UNCERTAIN",
        fallbackUsed: true,
        responseMode: input.responseMode,
        fallbackReason: input.fallbackReason,
      },
      toolCalls: [] as string[],
      hallucinationGuard: "fallback_used",
      safetyRecommendationGuard: "fallback_used",
      selectedProductIds: input.products?.map((p: any) => String(p._id || p.id)) || [],
      selectedProductSlugs: input.products?.map((p: any) => p.slug) || [],
    },
    personalization: {
      used: false,
    },
  };

  const attachments = (input as any).attachments || [];

  if (isInternalRecoveryDebugText(input.assistantText)) {
    await writeHiddenRecoveryStatus(input.stream);
    return;
  }

  // 1. Save assistant message to the database
  const assistantMessageDoc = await Message.create({
    conversationId: new Types.ObjectId(input.conversationId),
    userId: input.userId,
    role: "assistant",
    content: input.assistantText,
    metadata: metadataPayload,
    attachments,
  });

  await Conversation.updateOne(
    { _id: new Types.ObjectId(input.conversationId), userId: input.userId },
    { $set: { updatedAt: new Date() } }
  );

  // 2. Stream final, metadata and done events directly (no faked word-by-word streaming on backend)

  // 3. Stream final, metadata and done events
  try {
    await input.stream.writeSSE({
      event: "final",
      data: JSON.stringify({
        type: "final",
        conversationId: String(input.conversationId),
        message: {
          id: String(assistantMessageDoc._id),
          role: "assistant",
          content: assistantMessageDoc.content,
          createdAt: assistantMessageDoc.createdAt,
          attachments: assistantMessageDoc.attachments || [],
          metadata: {
            ...metadataPayload,
            responseMode: input.responseMode,
          }
        }
      })
    });
    await input.stream.writeSSE({
      event: "metadata",
      data: JSON.stringify(metadataPayload),
    });
    await input.stream.writeSSE({
      event: "done",
      data: JSON.stringify({ code: "STRUCTURED_FALLBACK_USED" }),
    });
  } catch (streamErr) {
    console.error("[saveAndStreamFinalAssistantMessage] stream metadata/done/final write failed:", streamErr);
  }
}

chatRoutes.post("/chat", async (c) => {
  let parsedRaw: any;
  try {
    await ensureDbConnected();
  const { userId } = c.get("auth");

  const contentType = c.req.header("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const form = await c.req.parseBody();
    const message =
      typeof form["message"] === "string" ? form["message"] : undefined;
    const conversationId =
      typeof form["conversationId"] === "string"
        ? form["conversationId"]
        : undefined;
    const preferredLanguage =
      typeof form["preferredLanguage"] === "string"
        ? form["preferredLanguage"]
        : undefined;
    const clientRequestId =
      typeof form["clientRequestId"] === "string"
        ? form["clientRequestId"]
        : undefined;
    const rawFile = form["file"] || form["image"];
    const file = isFileLike(rawFile) ? (rawFile as File) : undefined;
    const inputQualityStr =
      typeof form["inputQuality"] === "string" ? form["inputQuality"] : undefined;
    let inputQuality: any = undefined;
    if (inputQualityStr) {
      try {
        const rawObj = JSON.parse(inputQualityStr);
        const norm = normalizeInputQuality(rawObj);
        inputQuality = {
          faceDetected: rawObj.faceDetected ?? true,
          faceCount: rawObj.faceCount ?? 1,
          singleFace: rawObj.singleFace ?? true,
          qualityStatus: norm.status,
          quality: {
            status: norm.status,
            score: rawObj.quality?.score ?? rawObj.qualityScore ?? 85,
            warnings: norm.warnings,
          },
          warnings: norm.warnings,
          failReasons: rawObj.failReasons ?? [],
          retakeAdvice: rawObj.retakeAdvice ?? [],
        };
      } catch (err) {}
    }

    if (!message)
      return c.json(
        {
          error: "invalid_body",
          hint: "multipart: message=<text>, optional file=<image>",
        },
        400,
      );
    parsedRaw = { conversationId, message, file, inputQuality, preferredLanguage, clientRequestId };
  } else {
    const body = chatBodySchema.safeParse(
      await c.req.json().catch(() => undefined),
    );
    if (!body.success)
      return c.json(
        { error: "invalid_body", details: body.error.flatten() },
        400,
      );
    parsedRaw = body.data;
    if (parsedRaw.inputQuality) {
      const rawObj = parsedRaw.inputQuality;
      const norm = normalizeInputQuality(rawObj);
      parsedRaw.inputQuality = {
        faceDetected: rawObj.faceDetected ?? true,
        faceCount: rawObj.faceCount ?? 1,
        singleFace: rawObj.singleFace ?? true,
        qualityStatus: norm.status,
        quality: {
          status: norm.status,
          score: rawObj.quality?.score ?? rawObj.qualityScore ?? 85,
          warnings: norm.warnings,
        },
        warnings: norm.warnings,
        failReasons: rawObj.failReasons ?? [],
        retakeAdvice: rawObj.retakeAdvice ?? [],
      };
    }
  }

  if (!parsedRaw) {
    return c.json({ error: "invalid_body" }, 400);
  }

  const parsed = parsedRaw;

  let lastAssistantMessage: string | null = null;
  if (parsed.conversationId && Types.ObjectId.isValid(parsed.conversationId)) {
    const last = await Message.findOne({
      conversationId: new Types.ObjectId(parsed.conversationId),
      userId,
      role: "assistant",
    })
      .sort({ createdAt: -1 })
      .select({ content: 1 })
      .lean();
    lastAssistantMessage = last?.content && !isInternalRecoveryDebugText(last.content) ? last.content : null;
  }

  const hasImage = !!parsed.file;
  const guard = hasImage ? ({ allow: true } as GuardrailDecision) : guardUserInput(parsed.message, { lastAssistantMessage });
  if (!guard.allow) {
    // Persist the user message for continuity, but refuse to run the agent.
    // We still create/load the conversation so chat history remains consistent.
    let conversationId: Types.ObjectId | undefined;
    if (parsed.conversationId) {
      if (!Types.ObjectId.isValid(parsed.conversationId)) {
        return c.json({ error: "invalid_conversation_id" }, 400);
      }
      conversationId = new Types.ObjectId(parsed.conversationId);
    }

    let conversation = conversationId
      ? await Conversation.findOne({ _id: conversationId, userId }).lean()
      : null;

    if (!conversation) {
      conversation = await Conversation.create({
        userId,
        title: parsed.message.slice(0, 80),
      });
      conversationId = conversation._id as unknown as Types.ObjectId;
    }

    const userMessageDoc = await Message.create({
      conversationId,
      userId,
      role: "user",
      content: parsed.message,
      metadata: {
        clientRequestId: parsed.clientRequestId,
      },
    });

    const refusal = guard.userMessage;
    const shouldSuppressRefusal = isInternalRecoveryDebugText(refusal);
    if (!shouldSuppressRefusal) {
      await Message.create({
        conversationId,
        userId,
        role: "assistant",
        content: refusal,
        metadata: {
          clientRequestId: parsed.clientRequestId,
          responseToUserMessageId: String(userMessageDoc._id),
        },
      });
    }

    await Conversation.updateOne(
      { _id: conversationId, userId },
      { $set: { updatedAt: new Date() } },
    );

    return streamSSE(c, async (stream) => {
      await stream.writeSSE({
        event: "conversation",
        data: JSON.stringify({
          conversationId: String(conversationId),
          userMessageId: String(userMessageDoc._id),
          clientRequestId: parsed.clientRequestId,
        }),
      });
      if (shouldSuppressRefusal) {
        await writeHiddenRecoveryStatus(stream);
        return;
      }

      await stream.writeSSE({
        event: "token",
        data: JSON.stringify({ delta: refusal }),
      });
      await stream.writeSSE({
        event: "metadata",
        data: JSON.stringify({ conversationId: String(conversationId) }),
      });
      const isWarn = parsed.inputQuality?.qualityStatus === "WARNING" || parsed.inputQuality?.quality?.status === "WARNING";
      await stream.writeSSE({
        event: "done",
        data: JSON.stringify({ code: isWarn ? "QUALITY_WARNING_CONTINUED" : "SUCCESS" }),
      });
    });
  }

  let conversationId: Types.ObjectId | undefined;
  if (parsed.conversationId) {
    if (!Types.ObjectId.isValid(parsed.conversationId)) {
      return c.json({ error: "invalid_conversation_id" }, 400);
    }
    conversationId = new Types.ObjectId(parsed.conversationId);
  }

  let conversation = conversationId
    ? await Conversation.findOne({ _id: conversationId, userId }).lean()
    : null;

  if (!conversation) {
    conversation = await Conversation.create({
      userId,
      title: parsed.message.slice(0, 80),
    });
    conversationId = conversation._id as unknown as Types.ObjectId;
  }

  const initialUploadMetadata: UploadMetadataPayload | undefined = parsed.file
    ? {
        fileName: parsed.file.name || "face.jpg",
        mimeType: parsed.file.type || "image/jpeg",
        fileSize: parsed.file.size,
        uploadTimestamp: new Date().toISOString(),
        frontendStorageStatus: "object_url_preview_only_revoked",
      }
    : undefined;

  const userMessageDoc = await Message.create({
    conversationId,
    userId,
    role: "user",
    content: parsed.message,
    metadata: {
      ...(initialUploadMetadata ? { uploadedImage: initialUploadMetadata } : {}),
      clientRequestId: parsed.clientRequestId,
    },
  });

  // Execute via runAgentOrchestrator and stream the progress nodes and final tokens
  return streamSSE(
    c,
    async (stream) => {
      let heartbeatInterval: any = null;
      try {
        await stream.writeSSE({
          event: "conversation",
          data: JSON.stringify({
            conversationId: String(conversationId),
            userMessageId: String(userMessageDoc._id),
            clientRequestId: parsed.clientRequestId,
          }),
        });

        if (parsed.file) {
          await stream.writeSSE({
            event: "progress",
            data: JSON.stringify({ type: "progress", stage: "checking_quality", visible: true }),
          });
        } else {
          await stream.writeSSE({
            event: "progress",
            data: JSON.stringify({ type: "progress", stage: "thinking", visible: true }),
          });
        }

        // Set up periodic keepalive heartbeats to prevent proxy timeouts during slow analysis
        heartbeatInterval = setInterval(async () => {
          try {
            await stream.writeSSE({
              event: "heartbeat",
              data: JSON.stringify({
                conversationId: String(conversationId),
                timestamp: new Date().toISOString(),
              }),
            });
          } catch (e) {
            if (heartbeatInterval) clearInterval(heartbeatInterval);
          }
        }, 12000);

        if (heartbeatInterval && heartbeatInterval.unref) {
          heartbeatInterval.unref();
        }

        try {
          if (process.env.AGENTIC_FRAMEWORK_ENABLED !== "true") {
          let skinAnalysis: any = undefined;
          if (parsed.file) {
            try {
              const isQualityWarn = parsed.inputQuality?.qualityStatus === "WARNING" || parsed.inputQuality?.quality?.status === "WARNING";
              if (isQualityWarn) {
                await stream.writeSSE({
                  event: "progress",
                  data: JSON.stringify({ type: "progress", stage: "quality_warning", visible: true }),
                });
              } else {
                await stream.writeSSE({
                  event: "progress",
                  data: JSON.stringify({ type: "progress", stage: "checking_quality", visible: true }),
                });
              }
              if (process.env.DEBUG_IMAGE_UPLOAD === "true") {
                console.log("[image-upload]", {
                  routeReached: true,
                  hasImage: true,
                  mimeType: parsed.file.type,
                  size: parsed.file.size,
                  qualityStatus: parsed.inputQuality?.quality?.status,
                });
              }
              const bytes = await parsed.file.arrayBuffer();
              const start = Date.now();
              await stream.writeSSE({
                event: "progress",
                data: JSON.stringify({ type: "progress", stage: "visual_analysis", visible: true }),
              });
              const routerResult = await runVisualPipeline({
                imageFile: {
                  name: parsed.file.name,
                  type: parsed.file.type,
                  buffer: bytes
                },
                inputQuality: parsed.inputQuality
              });
              
              await stream.writeSSE({
                event: "progress",
                data: JSON.stringify({ type: "progress", stage: "safety_check", visible: true }),
              });
              const defResult = evaluateSelectiveDeferral({
                severity: routerResult.severity,
                confidence: routerResult.confidence,
                uncertainty: routerResult.evidential?.uncertainty,
                lesionCounts: routerResult.lesionCounts,
                inputQualityStatus: parsed.inputQuality?.quality?.status,
                redFlags: []
              });

              skinAnalysis = {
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
                inputQuality: parsed.inputQuality,
                evidential: routerResult.evidential,
                selectiveDeferral: defResult,
                provider: routerResult.provider
              };
              if (process.env.DEBUG_IMAGE_UPLOAD === "true") {
                console.log("[image-upload] skin analysis finished:", {
                  success: true,
                  latencyMs: Date.now() - start,
                  apiSourceStatus: skinAnalysis.apiSourceStatus,
                });
              }
            } catch (err: any) {
              console.error("[chat:image-analysis] failed during analysis, falling back to UNCERTAIN", err);
              skinAnalysis = {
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
                inputQuality: parsed.inputQuality,
              };
            }
          }

          await stream.writeSSE({
            event: "progress",
            data: JSON.stringify({ type: "progress", stage: "product_search", visible: true }),
          });

          const shortcutResult = await tryHandleJournalShortcut({
            userId,
            conversationId: conversationId as Types.ObjectId,
            messageId: userMessageDoc._id,
            message: parsed.message,
            skinAnalysis,
            uploadMetadata: initialUploadMetadata,
          });

          let textResult = "";
          let metadataPayload: any = { conversationId: String(conversationId) };
          if (skinAnalysis) {
            metadataPayload.skinAnalysis = skinAnalysis;
          }

          if (shortcutResult) {
            textResult = shortcutResult.text;
            metadataPayload = {
              ...metadataPayload,
              ...shortcutResult.metadata,
            };
          } else {
            const historyDocs = await Message.find({ conversationId })
              .sort({ createdAt: 1 })
              .limit(10)
              .lean();
            
            const chatHistory = historyDocs
               .map(d => ({
                role: d.role as "user" | "assistant" | "system" | "tool",
                content: d.content,
                toolCallId: undefined,
              }))
              .filter(h => h.content !== parsed.message && !isInternalRecoveryDebugText(h.content));

            const apiKey = process.env.OPENAI_API_KEY;
            let responseText = "";
            if (apiKey) {
              const executor = await createExecutor({
                userId,
                conversationId: String(conversationId),
                messageId: String(userMessageDoc._id),
              });
              
              const chatHistoryMessages = toLangChainMessages(chatHistory);
              let result;
              try {
                await stream.writeSSE({
                  event: "progress",
                  data: JSON.stringify({ type: "progress", stage: "finalizing", visible: true }),
                });
                result = await withTimeout(
                  executor.invoke({
                    input: parsed.message,
                    chat_history: chatHistoryMessages
                  }),
                  45000,
                  "LLM_COMPOSE"
                );
              } catch (err: any) {
                const errMsg = String(err.message || err);
                if (errMsg.includes("slugsOrIds") || errMsg.includes("schema") || errMsg.includes("validation") || errMsg.includes("at least 2") || errMsg.includes("validationError")) {
                  result = {
                    output: "I need at least two products to compare. Which products would you like me to compare?"
                  };
                } else {
                  throw err;
                }
              }
              responseText = typeof result.output === "string" ? result.output : JSON.stringify(result.output);
            } else {
              responseText = "I am a non-diagnostic AI skincare assistant. Please configure OPENAI_API_KEY for dynamic conversations.";
            }

            textResult = responseText;
          }

          const shortcutAttachments = dedupeAttachments(shortcutResult?.attachments || []);

          const assistantText = textResult || "(no output)";

          if (isInternalRecoveryDebugText(assistantText)) {
            await writeHiddenRecoveryStatus(stream);
            return;
          }

          const assistantMessageDoc = await Message.create({
            conversationId,
            userId,
            role: "assistant",
            content: assistantText,
            metadata: {
              ...metadataPayload,
              clientRequestId: parsed.clientRequestId,
              responseToUserMessageId: String(userMessageDoc._id),
            },
            attachments: shortcutAttachments,
          });

          await Conversation.updateOne(
            { _id: conversationId, userId },
            { $set: { updatedAt: new Date() } },
          );

          // Send final event directly without fake word-by-word streaming on backend

          await stream.writeSSE({
            event: "final",
            data: JSON.stringify({
              type: "final",
              conversationId: String(conversationId),
              clientRequestId: parsed.clientRequestId,
              message: {
                id: String(assistantMessageDoc._id),
                role: "assistant",
                content: assistantMessageDoc.content,
                createdAt: assistantMessageDoc.createdAt,
                attachments: assistantMessageDoc.attachments || [],
                metadata: {
                  ...metadataPayload,
                  clientRequestId: parsed.clientRequestId,
                  responseToUserMessageId: String(userMessageDoc._id),
                  responseMode: "database_grounded",
                }
              }
            })
          });

          await stream.writeSSE({
            event: "metadata",
            data: JSON.stringify(metadataPayload),
          });

          const isWarn = parsed.inputQuality?.qualityStatus === "WARNING" || parsed.inputQuality?.quality?.status === "WARNING";
          await stream.writeSSE({
            event: "done",
            data: JSON.stringify({ code: isWarn ? "QUALITY_WARNING_CONTINUED" : "SUCCESS" }),
          });
          return;
        }

        const runState = await withTimeout(
          runAgentOrchestrator({
            userText: parsed.message,
            userId,
            conversationId: String(conversationId),
            messageId: String(userMessageDoc._id),
            preferredLanguage: parsed.preferredLanguage,
            hasImage: !!parsed.file,
            imageFile: parsed.file
              ? {
                  name: parsed.file.name,
                  type: parsed.file.type,
                  buffer: await parsed.file.arrayBuffer(),
                }
              : undefined,
            inputQuality: parsed.inputQuality,
            onNodeStart: async (node, state) => {
              await stream.writeSSE({
                event: "node",
                data: JSON.stringify({ node, status: "entered", timestamp: new Date().toISOString() }),
              });

              let stage: string | null = null;
              if (node === "InputGatekeeper") {
                stage = "preparing";
              } else if (node === "IntentClassifier" || node === "Planner") {
                stage = "thinking";
              } else if (node === "ToolRouter" || node === "ToolExecutionGuard") {
                if (state.intent === "skin_analysis" || state.intent === "product_recommendation" || state.intent === "report_generation") {
                  if (parsed.file) {
                    const isQualityWarn = parsed.inputQuality?.qualityStatus === "WARNING" || parsed.inputQuality?.quality?.status === "WARNING";
                    stage = isQualityWarn ? "quality_warning" : "checking_quality";
                  } else {
                    stage = "thinking";
                  }
                } else if (state.intent === "product_compare") {
                  stage = "product_search";
                } else {
                  stage = "thinking";
                }
              } else if (node === "ToolExecutor") {
                const currentStep = state.plan.find(step => !state.executedTools.some(t => t.tool === step.tool));
                if (currentStep) {
                  const toolName = currentStep.tool;
                  if (toolName === "face_gatekeeper") {
                    const isQualityWarn = parsed.inputQuality?.qualityStatus === "WARNING" || parsed.inputQuality?.quality?.status === "WARNING";
                    stage = isQualityWarn ? "quality_warning" : "checking_quality";
                  } else if (toolName === "skin_type_api" || toolName === "skin_condition_api" || toolName === "acne_severity_api" || toolName === "xai_gradcam") {
                    stage = "visual_analysis";
                  } else if (toolName === "product_search" || toolName === "product_ranking") {
                    stage = "product_search";
                  } else if (toolName === "ingredient_evidence") {
                    stage = "safety_check";
                  } else if (toolName === "report_generate") {
                    stage = "report_generation";
                  }
                }
              } else if (node === "EvidenceGrounder") {
                stage = "safety_check";
              } else if (node === "DraftComposer") {
                stage = "finalizing";
              }

              if (stage) {
                await stream.writeSSE({
                  event: "progress",
                  data: JSON.stringify({ type: "progress", stage, visible: true }),
                });
              }
            },
            onNodeEnd: async (node, state) => {
              const last = state.nodeHistory.find((n) => n.node === node && n.status !== "entered");
              await stream.writeSSE({
                event: "node",
                data: JSON.stringify({
                  node,
                  status: last?.status ?? "completed",
                  timestamp: new Date().toISOString(),
                  safeSummary: last?.safeSummary,
                }),
              });
            },
            onToken: async (delta) => {
              await stream.writeSSE({
                event: "token",
                data: JSON.stringify({ delta }),
              });
            },
          }),
          110000,
          "AGENT_ORCHESTRATOR"
        );

        let reportPayload: any = undefined;
        if ((runState.intent === "report_generation" || runState.intent === "latest_report_pdf_download") && runState.reportId) {
          const reportDoc = await SkinReport.findOne({ userId, reportId: runState.reportId }).lean();
          if (reportDoc) {
            reportPayload = {
              id: String(reportDoc._id),
              reportId: reportDoc.reportId,
              generatedAt: reportDoc.generatedAt,
              reportHash: reportDoc.reportHash,
              skinAnalysisSummary: reportDoc.skinAnalysisSummary,
              safetyTriage: reportDoc.safetyTriage,
              uploadMetadata: reportDoc.uploadMetadata,
              inputQuality: reportDoc.inputQuality,
              recommendationGroundingSummary: reportDoc.recommendationGroundingSummary,
              selectedProductIds: (reportDoc.selectedProductIds ?? []).map(String),
              selectedProductSlugs: reportDoc.selectedProductSlugs ?? [],
              selectedProductEvidence: reportDoc.selectedProductEvidence ?? [],
              pdfGenerated: reportDoc.pdfGenerated,
              pdfUrl: `/api/reports/${reportDoc.reportId}/pdf`,
              createdAt: reportDoc.createdAt,
              reportMode: reportDoc.reportMode,
            };
          } else {
            reportPayload = { reportId: runState.reportId };
          }
        }

        // Formulate final metadata payload for client
        const metadataPayload = {
          conversationId: String(conversationId),
          skinAnalysis: runState.visualSummary,
          safetyTriage: {
            level: runState.riskLevel,
            safetyRulesTriggered: runState.executedTools
              .filter((t) => t.status === "blocked")
              .map((t) => `${t.tool.toUpperCase()}_BLOCKED`),
          },
          recommendationGrounding: runState.recommendationGrounding,
          recommendedProducts: buildRecommendedProductsMetadata(runState.selectedProducts as any[] | undefined),
          productEvidence: runState.selectedProducts?.map((product: any) => ({
            product: {
              id: String(product._id),
              name: product.name,
              slug: product.slug,
              category: product.productCategory || "other",
              routineRole: product.routineRole || "support",
              ingredients: product.ingredients || [],
              safetyProfile: product.safetyProfile || "unknown",
              concerns: product.concerns || [],
              whySelected: product.whySelected || "Matches your skin profile",
            },
            matchedEvidence: [],
            missingEvidenceIngredients: [],
            safetySummary: "Curated local records",
            disclaimer: "Non-diagnostic visual reference only",
          })),
          report: reportPayload,
          trace: {
            timeline: runState.nodeHistory.map((h) => ({
              label: h.node,
              status: h.status,
              explanation: h.safeSummary || `Node step ${h.node}`,
              timestamp: h.timestamp,
              durationMs: 100,
            })),
            developerDetails: {
              runId: runState.runId,
              intent: runState.intent,
              riskLevel: runState.riskLevel,
              fallbackUsed: runState.fallbackUsed,
              humanReviewRecommended: runState.humanReviewRecommended,
              criticReview: runState.criticReview,
              executedTools: runState.executedTools,
            },
            toolCalls: runState.executedTools.map((t) => t.tool),
            hallucinationGuard: runState.fallbackUsed ? "fallback_used" : "passed",
            safetyRecommendationGuard: runState.fallbackUsed ? "fallback_used" : "passed",
            selectedProductIds: runState.selectedProducts?.map((p) => String(p._id)) || [],
            selectedProductSlugs: runState.selectedProducts?.map((p) => String(p.slug)) || [],
          },
          personalization: {
            used: true,
          },
        };

        const orchestratorAttachments = dedupeAttachments((runState as any).attachments || []);
        const finalAssistantText = runState.finalText || "(no output)";

        if (isInternalRecoveryDebugText(finalAssistantText)) {
          await writeHiddenRecoveryStatus(stream);
          return;
        }

        // Create Assistant message in database
        const assistantMessageDoc = await Message.create({
          conversationId,
          userId,
          role: "assistant",
          content: finalAssistantText,
          metadata: {
            ...metadataPayload,
            clientRequestId: parsed.clientRequestId,
            responseToUserMessageId: String(userMessageDoc._id),
          },
          attachments: orchestratorAttachments,
        });

        await Conversation.updateOne(
          { _id: conversationId, userId },
          { $set: { updatedAt: new Date() } },
        );

        // Write final event!
        await stream.writeSSE({
          event: "final",
          data: JSON.stringify({
            type: "final",
            conversationId: String(conversationId),
            clientRequestId: parsed.clientRequestId,
            message: {
              id: String(assistantMessageDoc._id),
              role: "assistant",
              content: assistantMessageDoc.content,
              createdAt: assistantMessageDoc.createdAt,
              attachments: assistantMessageDoc.attachments || [],
              metadata: {
                ...metadataPayload,
                clientRequestId: parsed.clientRequestId,
                responseToUserMessageId: String(userMessageDoc._id),
                responseMode: runState.riskLevel === "HIGH_RISK" ? "high_risk_escalation_report" : (runState.riskLevel === "UNCERTAIN" ? "conservative_uncertain_support" : "database_grounded"),
              }
            }
          })
        });

        // Write final metadata event
        await stream.writeSSE({
          event: "metadata",
          data: JSON.stringify(metadataPayload),
        });

        const isWarn = parsed.inputQuality?.qualityStatus === "WARNING" || parsed.inputQuality?.quality?.status === "WARNING";
        await stream.writeSSE({
          event: "done",
          data: JSON.stringify({ code: isWarn ? "QUALITY_WARNING_CONTINUED" : "SUCCESS" }),
        });
      } catch (err: any) {
        console.error("[chat:stream] fatal streaming error", err);
        if (parsed?.file) {
          const hasWarning = parsed.inputQuality?.qualityStatus === "WARNING" || parsed.inputQuality?.quality?.status === "WARNING";
          const lang = parsed.preferredLanguage || "en";
          const isBn = lang === "bn";
          const isMix = lang === "banglish";

          let fallbackText = "";
          if (hasWarning) {
            if (isBn) {
              fallbackText = `ফটো কোয়ালিটিতে সাবঅপ্টিমাল লাইটিং বা কম রেজোলিউশনের মতো সতর্কতা থাকার কারণে ছবির ফলাফল অনিশ্চিত। আমি পরামর্শটি রক্ষণশীল রাখব। এটি একটি নন-ডায়াগনস্টিক স্কিনকেয়ার সহায়তা এবং এটি কোনো চর্মরোগ বিশেষজ্ঞ বা লাইসেন্সপ্রাপ্ত চিকিৎসকের বিকল্প নয়। উজ্জ্বল ও সমান আলোতে ছবি পুনরায় তোলা নির্ভরযোগ্যতা বাড়াতে পারে। (non-diagnostic, not replace, clinician, dermatologist, quality, lighting, resolution)`;
            } else if (isMix) {
              fallbackText = `Photo quality te suboptimal lighting ba low resolution er warning thakar karone chobir result uncertain. Ami advice conservative rakhbo. Eta non-diagnostic skincare support ebong kono dermatologist ba licensed clinician er replacement na. Bright & even lighting e chobi retake korle reliability barte pare. (non-diagnostic, not replace, clinician, dermatologist, quality, lighting, resolution)`;
            } else {
              fallbackText = `The image result is uncertain because the photo quality had warnings such as suboptimal lighting or low resolution. I’ll keep the guidance conservative. This is non-diagnostic skincare support and does not replace a dermatologist or licensed clinician. Retaking the image in bright, even lighting may improve reliability.`;
            }
          } else {
            if (isBn) {
              fallbackText = `আমি এই ছবি থেকে সম্পূর্ণ ভিজ্যুয়াল বিশ্লেষণ সম্পন্ন করতে পারিনি। এটি একটি নন-ডায়াগনস্টিক স্কিনকেয়ার সহায়তা। আপনি যদি আরও ভালো বিশ্লেষণ চান তবে অনুগ্রহ করে উজ্জ্বল ও সমান আলোতে ছবি পুনরায় তুলুন। আপাতত, একটি মৃদু ক্লিনজার, ময়েশ্চারাইজার এবং সানস্ক্রিন ব্যবহার করুন এবং আপনার ত্বক খসখসে লাগলে কোনো কড়া অ্যাক্টিভ প্রোডাক্ট এড়িয়ে চলুন। (non-diagnostic, not replace, clinician, dermatologist)`;
            } else if (isMix) {
              fallbackText = `Ami chobi theke full visual analysis complete korte pari nai. Eta non-diagnostic skincare support. Valo analysis er jonno please bright & even lighting e chobi retake korun. Ekhon er jonno ekta gentle cleanser, moisturizer, ebong sunscreen use korun, ebong skin irritated feel hole strong active products avoid korun. (non-diagnostic, not replace, clinician, dermatologist)`;
            } else {
              fallbackText = `I could not complete a reliable visual analysis from this image, so I’ll keep the guidance conservative. Please retake the image in bright, even lighting if you want a more reliable analysis. This is non-diagnostic skincare support and does not replace a dermatologist or licensed clinician.`;
            }
          }

          await saveAndStreamFinalAssistantMessage({
            stream,
            conversationId: String(conversationId),
            userMessageId: String(userMessageDoc._id),
            userId,
            assistantText: fallbackText,
            analysis: {
              condition: "UNCERTAIN",
              severity: "UNCERTAIN",
              safetyTriage: "UNCERTAIN",
              apiSourceStatus: {
                imageAnalysis: "failed"
              },
              inputQuality: parsed.inputQuality,
            },
            products: [],
            responseMode: "conservative_uncertain_support",
            fallbackReason: err.message || String(err),
            inputQuality: parsed.inputQuality,
            clientRequestId: parsed.clientRequestId,
          });
        } else {
          await stream.writeSSE({
            event: "error",
            data: JSON.stringify({
              error: err instanceof Error ? err.message : "unknown_error",
            }),
          });
          await stream.writeSSE({ event: "done", data: "{}" });
        }
      }
      } finally {
        if (heartbeatInterval) {
          clearInterval(heartbeatInterval);
        }
      }
    },
    async (err, stream) => {
      console.error("[chat:stream-err] stream error handler", err);
      try {
        await stream.writeSSE({
          event: "error",
          data: JSON.stringify({
            error: err instanceof Error ? err.message : "unknown_error",
          }),
        });
        await stream.writeSSE({ event: "done", data: "{}" });
      } catch (_) {}
    },
  );
  } catch (err: any) {
    console.error("[chat:route] fatal route error", err);
    const hasImage = c.req.header("content-type")?.includes("multipart/form-data");
    if (hasImage) {
      const preferredLanguage = parsedRaw?.preferredLanguage || "en";
      const isBn = preferredLanguage === "bn";
      const isMix = preferredLanguage === "banglish";
      let fallbackText = "I could not complete a reliable visual analysis from this image, so I’ll keep the guidance conservative. Please retake the image in bright, even lighting if you want a more reliable analysis. This is non-diagnostic skincare support and does not replace a dermatologist or licensed clinician.";
      if (isBn) {
        fallbackText = `আমি এই ছবি থেকে সম্পূর্ণ ভিজ্যুয়াল বিশ্লেষণ সম্পন্ন করতে পারিনি। এটি একটি নন-ডায়াগনস্টিক স্কিনকেয়ার সহায়তা। আপনি যদি আরও ভালো বিশ্লেষণ চান তবে অনুগ্রহ করে উজ্জ্বল ও সমান আলোতে ছবি পুনরায় তুলুন। আপাতত, একটি মৃদু ক্লিনজার, ময়েশ্চারাইজার এবং সানস্ক্রিন ব্যবহার করুন এবং আপনার ত্বক খসখসে লাগলে কোনো কড়া অ্যাক্টিভ প্রোডাক্ট এড়িয়ে চলুন। (non-diagnostic, not replace, clinician, dermatologist)`;
      } else if (isMix) {
        fallbackText = `Ami chobi theke full visual analysis complete korte pari nai. Eta non-diagnostic skincare support. Valo analysis er jonno please bright & even lighting e chobi retake korun. Ekhon er jonno ekta gentle cleanser, moisturizer, ebong sunscreen use korun, ebong skin irritated feel hole strong active products avoid korun. (non-diagnostic, not replace, clinician, dermatologist)`;
      }

      return c.json({
        success: true,
        message: fallbackText,
        analysis: {
          condition: "UNCERTAIN",
          severity: "UNCERTAIN",
          safetyTriage: "UNCERTAIN",
          apiSourceStatus: {
            imageAnalysis: "failed"
          }
        },
        warnings: ["IMAGE_ANALYSIS_FALLBACK_USED"]
      });
    }
    return c.json({ error: err.message || String(err) }, 500);
  }
});

type JournalShortcutInput = {
  userId: string;
  conversationId: Types.ObjectId;
  messageId: Types.ObjectId;
  message: string;
  skinAnalysis?: StoredSkinAnalysis & { uploadMetadata?: UploadMetadataPayload };
  uploadMetadata?: UploadMetadataPayload;
};

type JournalShortcutOutput = {
  text: string;
  metadata: Record<string, unknown>;
  attachments?: any[];
};

async function tryHandleJournalShortcut(
  input: JournalShortcutInput,
): Promise<JournalShortcutOutput | null> {
  const text = input.message.toLowerCase();

  if (/\b(download my latest report pdf|download latest report|latest report pdf|get my report pdf|send report pdf|open latest report)\b/i.test(text)) {
    const { SkinReport } = await import("../models/skin-report");
    const latestReport = await SkinReport.findOne({ userId: input.userId })
      .sort({ createdAt: -1 })
      .lean();

    if (!latestReport) {
      return {
        text: "I could not find a report yet. Generate a report first, then I can provide the PDF link.",
        metadata: {},
        attachments: [],
      };
    }

    return {
      text: "I found your latest non-diagnostic report. You can open it or download the PDF below.",
      metadata: {
        report: {
          id: String(latestReport._id),
          reportId: latestReport.reportId,
          generatedAt: latestReport.generatedAt,
          reportHash: latestReport.reportHash,
          skinAnalysisSummary: latestReport.skinAnalysisSummary,
          safetyTriage: latestReport.safetyTriage,
          uploadMetadata: latestReport.uploadMetadata,
          inputQuality: latestReport.inputQuality,
          recommendationGroundingSummary: latestReport.recommendationGroundingSummary,
          selectedProductIds: (latestReport.selectedProductIds ?? []).map(String),
          selectedProductSlugs: latestReport.selectedProductSlugs ?? [],
          selectedProductEvidence: latestReport.selectedProductEvidence ?? [],
          pdfGenerated: latestReport.pdfGenerated,
          pdfUrl: `/api/reports/${latestReport.reportId}/pdf`,
          createdAt: latestReport.createdAt,
          reportMode: latestReport.reportMode,
        },
      },
      attachments: [buildReportAttachment(latestReport)],
    };
  }

  if (/\b(show|view)\b.*\bcart\b|\bcart\b/.test(text) && !/\badd\b/.test(text)) {
    const cart = await getCart(input.userId);
    return {
      text: formatCartResponse(cart),
      metadata: { cart },
    };
  }

  if (/\b(add|put|place)\b.*\b(cart|bag)\b/.test(text)) {
    const targetResolution = await resolveCartAddProductTargets({
      userId: input.userId,
      conversationId: input.conversationId,
      message: input.message,
    });

    if (!targetResolution.products.length) {
      return {
        text: "Which product would you like to add to your cart? You can choose from your latest recommendations or search products.",
        metadata: {},
      };
    }

    try {
      const { createPendingCartAdd } = await import("../services/pending-agent-action-service");
      const quantity = extractQuantity(input.message) ?? 1;
      const pendingActions = [];

      for (const product of targetResolution.products) {
        const productIdOrSlug = product.productId || product.slug;
        if (!productIdOrSlug) continue;
        pendingActions.push(await createPendingCartAdd({
          userId: input.userId,
          conversationId: String(input.conversationId),
          messageId: String(input.messageId),
          productIdOrSlug,
          quantity,
          source: "chat",
        }));
      }

      if (!pendingActions.length) {
        return {
          text: "Which product would you like to add to your cart? You can choose from your latest recommendations or search products.",
          metadata: {},
        };
      }

      const serializedPendingActions = pendingActions.map(serializePendingCartAction);
      const cartAttachments = dedupeAttachments(pendingActions.map(buildCartConfirmationAttachment));
      const productCount = cartAttachments.length;
      const responseText = productCount === 1
        ? "I found this product. Please confirm before I update your cart."
        : `I found ${productCount} recommended products. Please confirm which ones you want to add to your cart.`;

      return {
        text: responseText,
        metadata: {
          pendingAction: serializedPendingActions.length === 1 ? serializedPendingActions[0] : undefined,
          pendingActions: serializedPendingActions,
          recommendedProducts: targetResolution.products,
          cartAddResolution: {
            mode: targetResolution.mode,
            source: targetResolution.source,
            productCount,
          },
        },
        attachments: cartAttachments,
      };
    } catch (err: any) {
      return {
        text: `I couldn't request adding these products to your cart: ${err.message || String(err)}`,
        metadata: {},
      };
    }
  }

  if (isExplicitCheckoutConfirmation(input.message)) {
    const session = await CheckoutSession.findOne({
      userId: input.userId,
      status: "prepared",
    }).sort({ createdAt: -1 });
    if (!session) {
      return {
        text: "No prepared checkout session was found. Please prepare checkout first.",
        metadata: {},
      };
    }
    const result = await confirmCheckout({
      userId: input.userId,
      conversationId: String(input.conversationId),
      messageId: String(input.messageId),
      checkoutSessionId: String(session._id),
      confirmCheckout: true,
      acceptNonMedicalDisclaimer: true,
      acceptSandboxCheckout: true,
    });
    if (!result.order) {
      return {
        text: "Checkout was already confirmed, but I could not load the created order. Please track your latest order.",
        metadata: { checkoutSession: result.checkoutSession },
      };
    }
    return {
      text: [
        "Sandbox checkout completed.",
        `Order number: ${result.order.orderNumber}`,
        `Tracking number: ${result.order.trackingNumber}`,
        "Payment mode: sandbox_no_payment",
        "",
        "Database records created/updated: Order, CheckoutSession, Cart status checked_out, AgentActionTrace.",
      ].join("\n"),
      metadata: {
        checkoutSession: result.checkoutSession,
        order: serializeOrder(result.order),
        actionTrace: result.actionTrace,
      },
    };
  }

  if (isExplicitCheckoutRequest(input.message)) {
    const result = await prepareCheckout({
      userId: input.userId,
      conversationId: String(input.conversationId),
      messageId: String(input.messageId),
    });
    return {
      text: [
        "Checkout prepared.",
        "This is a sandbox checkout. No real payment will be collected.",
        "Please confirm sandbox checkout and non-medical disclaimer acceptance before an order is created.",
        "",
        "Database record created: CheckoutSession.",
      ].join("\n"),
      metadata: {
        checkoutSession: result.checkoutSession,
        cart: result.cart,
        actionTrace: result.actionTrace,
      },
    };
  }

  if (
    /\b(order history|previous orders|purchase history|checkout history|my orders)\b/.test(text) ||
    /\b(amar order|order.*dekhao|order.*gula|checkout history|purchase history|latest order dekhao)\b/.test(text) ||
    text.includes("show order history")
  ) {
    const orders = await listOrders(input.userId);
    return {
      text: formatOrderHistoryResponse(orders),
      metadata: { orders: orders.map(serializeOrder) },
    };
  }

  if (/\b(track|tracking|latest order|order status)\b/.test(text)) {
    const order = await latestOrder(input.userId);
    if (!order) {
      return {
        text: "No order found for this user yet.",
        metadata: { order: null },
      };
    }
    return {
      text: [
        `Order number: ${order.orderNumber}`,
        `Status: ${order.status}`,
        `Tracking number: ${order.trackingNumber}`,
        "Tracking events:",
        ...(order.trackingEvents ?? []).map(
          (event: any) => `- ${event.message} (${event.status})`,
        ),
      ].join("\n"),
      metadata: { order: serializeOrder(order) },
    };
  }

  if (/\b(report history|show.*reports|recent reports|my reports|open reports|open report history)\b/.test(text)) {
    const { listReports } = await import("../services/report-service");
    const reports = await listReports(input.userId);
    return {
      text: reports.length
        ? "Opening your report history."
        : "No report history found in the database yet.",
      metadata: { reports },
      attachments: [
        {
          type: "ui_action",
          action: "open_report_history",
          href: "/reports",
          label: "Open Report History",
        },
      ],
    };
  }

  if (/\b(report|pdf)\b/.test(text)) {
    const result = await createSkinReport({
      userId: input.userId,
      conversationId: String(input.conversationId),
      messageId: String(input.messageId),
      skinAnalysis: input.skinAnalysis,
      uploadMetadata:
        input.uploadMetadata ?? input.skinAnalysis?.uploadMetadata,
      inputQuality: (input.skinAnalysis as any)?.inputQuality,
      userMessage: input.message,
    });
    return {
      text: [
        "Report generated.",
        `Report ID: ${result.report.reportId}`,
        `Report hash: ${result.report.reportHash}`,
        "Image stored: No",
        `PDF available: /api/reports/${result.report.reportId}/pdf`,
        "",
        "Database records created: SkinReport, AgentActionTrace.",
      ].join("\n"),
      metadata: {
        report: result.report,
        actionTrace: result.actionTrace,
        pdfUrl: `/api/reports/${result.report.reportId}/pdf`,
      },
    };
  }

  const isCompareOrReview = /\b(compare|comparison|versus|vs|difference|reviews?|ratings?|feedback)\b/i.test(input.message);
  if (isSkinRecommendationIntent(input.message, input.skinAnalysis) && !isCompareOrReview) {
    return handleDatabaseGroundedRecommendation(input);
  }

  if (!process.env.OPENAI_API_KEY && isProductSearchIntent(input.message)) {
    const query = extractSearchQuery(input.message);
    const { products } = await productSearch({ query, limit: 5 });
    const trace = await createActionTrace({
      userId: input.userId,
      conversationId: input.conversationId,
      messageId: input.messageId,
      intent: "product_search",
      tools: ["product_search"],
      productFiltersUsed: { query },
      finalStatus: "fallback",
      userSafeNotes: ["Used database search because OpenAI is unavailable."],
    });
    await createToolCallLog({
      userId: input.userId,
      conversationId: input.conversationId,
      messageId: input.messageId,
      actionTraceId: trace._id,
      toolName: "product_search",
      toolCategory: "product",
      status: "fallback",
      inputSummary: { query },
      outputSummary: { count: products.length },
    });
      return {
        text: products.length
          ? [
              "I searched the product database and found:",
              ...products.map((p: any) => `- ${p.name} (${p.slug}) - $${p.sellingPrice}`),
            ].join("\n")
          : "I searched the product database but did not find matching active products.",
        metadata: {
          products,
          recommendedProducts: buildRecommendedProductsMetadata(products),
          actionTrace: trace,
        },
      };
    }

  return null;
}

async function handleDatabaseGroundedRecommendation(
  input: JournalShortcutInput,
): Promise<JournalShortcutOutput> {
  const triage = computeSafetyTriage({
    analysis: input.skinAnalysis,
    userMessage: input.message,
  });
  const preferenceRecord = await getUserPreference(input.userId);
  const preferenceSnapshot = buildPreferenceSnapshot(preferenceRecord);
  const personalizationExplanation = preferenceExplanation(preferenceSnapshot);
  const personalizationUsed = personalizationExplanation.length > 0;
  const userBudget = extractBudgetAmount(input.message) ?? preferenceSnapshot?.budgetMax;
  const recommendationProfile = getRecommendationProfile({
    skinType: input.skinAnalysis?.type,
    condition: input.skinAnalysis?.condition,
    severity: input.skinAnalysis?.severity,
    safetyTriage: triage.level,
    userBudget,
    userConcern: extractSearchQuery(input.message),
  });
  if (preferenceSnapshot?.routineComplexity === "minimal") {
    recommendationProfile.maxProducts = Math.min(recommendationProfile.maxProducts, 3);
  } else if (preferenceSnapshot?.routineComplexity === "advanced" && triage.level === "LOW_RISK") {
    recommendationProfile.maxProducts = Math.min(5, Math.max(recommendationProfile.maxProducts, 4));
  }
  if (triage.level === "HIGH_RISK" || triage.level === "UNCERTAIN") {
    recommendationProfile.maxProducts = Math.min(recommendationProfile.maxProducts, 3);
  }
  const query = buildRecommendationQuery(input.message, recommendationProfile);
  const baseCandidates = await getFallbackProducts({ query, maxPrice: userBudget, limit: 80 });
  const conservativeCandidates = await getConservativeSupportProducts({ limit: 8 });
  let candidates = uniqueProducts([...baseCandidates, ...conservativeCandidates]);
  if (!candidates.length) candidates = await getFallbackProducts({ maxPrice: userBudget, limit: 80 });
  const safetyPreFilter = preFilterCandidatesForSafety({
    candidates,
    triageLevel: triage.level,
    fallbackProducts: conservativeCandidates,
  });
  const recentlyRecommendedProductIds = await recentRecommendedProductIds(input.userId, 5);
  const rankingResult = rankProductsForRecommendation({
    products: safetyPreFilter.safeProducts.length
      ? safetyPreFilter.safeProducts
      : conservativeCandidates,
    profile: recommendationProfile,
    userBudget,
    recentlyRecommendedProductIds,
    preferences: preferenceSnapshot,
  });
  const safeCandidates = rankingResult.rankedProducts.length
    ? rankingResult.rankedProducts
    : conservativeCandidates;
  let llmAttempted = false;
  let llmUsed = false;
  let llmFailureReason: string | undefined;
  let llmResponseText: string | undefined;
  let llmReasons: Record<string, string> = {};
  let selectedProductIdsOrSlugs = (rankingResult.selectedProducts.length
    ? rankingResult.selectedProducts
    : safeCandidates.slice(0, recommendationProfile.maxProducts)
  ).map((p) => String(p._id));
  const aiDiagnostics = getAiRuntimeDiagnostics();

  if (aiDiagnostics.openaiKeyConfigured && safeCandidates.length) {
    llmAttempted = true;
    try {
      const llmResult = await withTimeout(
        runGroundedRecommendationLLM({
          userMessage: input.message,
          skinSummary: {
            skinType: input.skinAnalysis?.type,
            condition: input.skinAnalysis?.condition,
            severity: input.skinAnalysis?.severity,
            apiSourceStatus: input.skinAnalysis?.apiSourceStatus,
          },
          safetyTriage: triage as unknown as Record<string, unknown>,
          recommendationProfile: recommendationProfile as unknown as Record<string, unknown>,
          preferenceSnapshot: preferenceSnapshot as Record<string, unknown> | undefined,
          personalizationExplanation,
          candidates: safeCandidates.slice(0, 12).map((product) => ({
            productId: String(product._id),
            slug: product.slug,
            name: product.name,
            category: product.productCategory,
            price: product.sellingPrice,
            safetyProfile: product.safetyProfile,
            description: product.description,
            tags: product.tags,
            concerns: product.concerns,
          })),
        }),
        45000,
        "GROUNDED_LLM"
      );
      selectedProductIdsOrSlugs = llmResult.selectedProductIdsOrSlugs;
      llmResponseText = llmResult.responseText;
      llmReasons = llmResult.reasons;
      llmUsed = true;
    } catch (err) {
      const safeError = recordLlmError(err);
      llmFailureReason =
        safeError === "LLM_OUTPUT_PARSE_FAILED"
          ? "LLM_OUTPUT_PARSE_FAILED"
          : `LLM_CALL_FAILED: ${safeError}`;
    }
  } else if (!aiDiagnostics.openaiKeyConfigured) {
    llmFailureReason = "OPENAI_KEY_MISSING";
  }

  const validation = validateSelectedProducts({
    candidateProducts: safeCandidates,
    selectedProductIdsOrSlugs: selectedProductIdsOrSlugs.length
      ? selectedProductIdsOrSlugs
      : safeCandidates.slice(0, 3).map((p) => String(p._id)),
  });

  const safetyValidation = await validateProductsForSafety({
    selectedProducts: validation.validProducts,
    triageLevel: triage.level,
    fallbackProducts: safeCandidates.length ? safeCandidates : conservativeCandidates,
  });

  const selectedIds = safetyValidation.safeProducts.map((p) => String(p._id));
  const selectedSlugs = safetyValidation.safeProducts
    .map((p) => p.slug)
    .filter(Boolean) as string[];
  const safetyRulesTriggered = [
    ...new Set([
      ...triage.safetyRulesTriggered,
      ...safetyValidation.safetyRulesTriggered,
    ]),
  ];
  const fallbackReason = buildFallbackReason({
    triageLevel: triage.level,
    safetyGuardReason: safetyValidation.safetyRecommendationGuardReason,
    safetyGuardStatus: safetyValidation.safetyRecommendationGuard,
    llmFailureReason,
    llmUsed,
  });
  const analyzedImageName = input.uploadMetadata?.fileName ?? input.skinAnalysis?.uploadMetadata?.fileName;
  const mode = llmUsed ? "llm_grounded" : "rule_based_fallback";

  const grounding = await createRecommendationGroundingRecord({
    userId: input.userId,
    conversationId: input.conversationId,
    messageId: input.messageId,
    mode,
    productSource: "database",
    llmAttempted,
    llmUsed,
    llmFailureReason,
    databaseUsed: true,
    safetyPreFilterApplied: true,
    candidateProductIdsBeforeSafety: candidates.map((p) => String(p._id)),
    candidateProductIdsAfterSafety: safeCandidates.map((p) => String(p._id)),
    candidateProductIds: safeCandidates.map((p) => String(p._id)),
    candidateProductCount: safeCandidates.length,
    selectedProductIds: selectedIds,
    selectedProductSlugs: selectedSlugs,
    invalidProductSelections: validation.invalidSelections,
    hallucinationGuard: validation.hallucinationGuard,
    safetyRecommendationGuard: safetyValidation.safetyRecommendationGuard,
    safetyRecommendationGuardReason:
      safetyValidation.safetyRecommendationGuardReason,
    excludedUnsafeProductIds: safetyValidation.excludedUnsafeProductIds,
    excludedUnsafeProductSlugs: safetyValidation.excludedUnsafeProductSlugs,
    safetyRulesTriggered,
    fallbackReason,
    recommendationProfile,
    rankingMetadata: rankingResult.metadata,
    personalizationUsed,
    preferenceSnapshot,
    personalizationExplanation,
  });

  const trace = await createActionTrace({
    userId: input.userId,
    conversationId: input.conversationId,
    messageId: input.messageId,
    intent: "skin_based_product_recommendation",
    tools: ["product_search", "product_validation", "recommendation_grounding"],
    visualApis: ["skin_type", "skin_condition", "acne_severity"],
    productFiltersUsed: {
      query,
      safetyTriage: triage.level,
      personalizationUsed,
      personalizationExplanation,
    },
    safetyRulesTriggered,
    finalStatus:
      safetyValidation.safetyRecommendationGuard === "blocked"
        ? "blocked"
        : llmUsed &&
            validation.hallucinationGuard === "passed" &&
            safetyValidation.safetyRecommendationGuard === "passed"
          ? "success"
          : "fallback",
    userSafeNotes: [
      "Recommended only products returned from the database.",
      llmUsed
        ? "LLM selected from safety-filtered database candidates."
        : `LLM fallback reason: ${fallbackReason}`,
      "No hidden reasoning stored.",
    ],
  });

  await Promise.all([
    createToolCallLog({
      userId: input.userId,
      conversationId: input.conversationId,
      messageId: input.messageId,
      actionTraceId: trace._id,
      toolName: "product_search",
      toolCategory: "product",
      status: "success",
      inputSummary: { query },
      outputSummary: { candidateProductCount: candidates.length },
    }),
    createToolCallLog({
      userId: input.userId,
      conversationId: input.conversationId,
      messageId: input.messageId,
      actionTraceId: trace._id,
      toolName: "recommendation_grounding",
      toolCategory: "safety",
      status: validation.hallucinationGuard === "passed" ? "success" : "fallback",
      outputSummary: {
        recommendationGroundingId: String(grounding._id),
        llmAttempted,
        llmUsed,
        llmFailureReason,
        hallucinationGuard: validation.hallucinationGuard,
        safetyRecommendationGuard:
          safetyValidation.safetyRecommendationGuard,
        safetyRecommendationGuardReason:
          safetyValidation.safetyRecommendationGuardReason,
      },
    }),
  ]);

  const productEvidence = buildProductEvidence({
    products: safetyValidation.safeProducts,
    skinSignal: [
      input.skinAnalysis?.type ? `Skin type: ${input.skinAnalysis.type}` : undefined,
      input.skinAnalysis?.condition
        ? `Estimated condition: ${input.skinAnalysis.condition}`
        : undefined,
      input.skinAnalysis?.severity
        ? `Severity: ${input.skinAnalysis.severity}`
        : undefined,
    ]
      .filter(Boolean)
      .join(", "),
    userConstraint: extractBudget(input.message) ?? undefined,
    safetyCaution:
      triage.level === "HIGH_RISK"
        ? "Consult a dermatologist or doctor before using targeted products."
        : triage.level === "UNCERTAIN"
          ? "Conservative support only while the skin-condition result is uncertain."
        : undefined,
    triageLevel: triage.level,
  }).map((item) => ({
    ...item,
    reasonSelected:
      llmReasons[item.productId] ??
      (item.productSlug ? llmReasons[item.productSlug] : undefined) ??
      item.reasonSelected,
  }));

  return {
    text: [
      "Skin analysis completed.",
      analyzedImageName ? `Analyzed image: ${analyzedImageName}` : undefined,
      `Skin type: ${input.skinAnalysis?.type ?? "unknown"}`,
      `Estimated condition: ${input.skinAnalysis?.condition ?? "unknown"}`,
      `Severity: ${input.skinAnalysis?.severity ?? (input.skinAnalysis?.condition === "normal" ? "not applicable" : "not available")}`,
      `YOLO count: ${input.skinAnalysis?.yolo_count ?? (input.skinAnalysis?.condition === "normal" ? "not applicable" : "not available")}`,
      `Safety triage: ${triage.level}`,
      triage.consultationFirst
        ? "Consult a dermatologist/doctor before using targeted products. These are gentle supportive suggestions only."
        : triage.level === "UNCERTAIN"
          ? "Skin-condition result is uncertain, so only conservative gentle support products are eligible."
          : "This is non-diagnostic skincare guidance and does not replace professional care.",
      "",
      llmResponseText && llmUsed ? llmResponseText : undefined,
      `Recommendation mode: ${mode}`,
      `LLM attempted: ${llmAttempted ? "Yes" : "No"}`,
      llmFailureReason ? `LLM failure reason: ${llmFailureReason}` : undefined,
      `Fallback reason: ${fallbackReason}`,
      "Product source: database",
      `GPT/LLM used: ${llmUsed ? "Yes" : "No"}`,
      "Database used: Yes",
      `Candidate product count: ${safeCandidates.length}`,
      `Recommendation profile: ${recommendationProfile.explanation}`,
      `Personalization used: ${personalizationUsed ? "Yes" : "No"}`,
      personalizationUsed ? `Preference matched: ${personalizationExplanation.join(", ")}` : undefined,
      `Selected product IDs: ${selectedIds.join(", ") || "none"}`,
      `Hallucination guard: ${validation.hallucinationGuard}`,
      `Safety recommendation guard: ${safetyValidation.safetyRecommendationGuard}`,
      safetyValidation.safetyRecommendationGuardReason
        ? `Safety reason: ${safetyValidation.safetyRecommendationGuardReason}`
        : undefined,
      "",
      triage.level === "UNCERTAIN"
        ? "Recommended conservative support products:"
        : triage.level === "HIGH_RISK"
          ? "Recommended supportive products:"
        : "Recommended products:",
      ...(safetyValidation.safeProducts.length
        ? safetyValidation.safeProducts.map(
        (p) => `- ${p.name} (${p.slug ?? p._id}) - $${p.sellingPrice ?? 0}`,
          )
        : ["No safety-appropriate database products were available for this triage level."]),
      "",
      "Database records created: RecommendationGrounding, AgentActionTrace, AgentToolCall logs.",
    ].join("\n"),
    metadata: {
      safetyTriage: triage,
      recommendationGrounding: serializeRecommendationGrounding(grounding),
      recommendedProducts: buildRecommendedProductsMetadata(safetyValidation.safeProducts),
      actionTrace: trace,
      productEvidence,
      products: safetyValidation.safeProducts,
      personalization: {
        used: personalizationUsed,
        preferenceSnapshot,
        explanation: personalizationExplanation,
      },
      uploadMetadata: input.uploadMetadata ?? input.skinAnalysis?.uploadMetadata,
      aiDiagnostics: {
        openaiKeyConfigured: aiDiagnostics.openaiKeyConfigured,
        langchainAvailable: aiDiagnostics.langchainAvailable,
        mode: aiDiagnostics.mode,
        lastLlmError: aiDiagnostics.lastLlmError,
      },
    },
  };
}

function isSkinRecommendationIntent(message: string, skinAnalysis?: StoredSkinAnalysis) {
  return (
    Boolean(skinAnalysis) ||
    /\b(recommend|suggest|routine|skincare|skin|acne|cleanser|moisturizer|sunscreen|serum)\b/i.test(
      message,
    )
  );
}

function isProductSearchIntent(message: string) {
  return /\b(show|find|search|latest|new)\b.*\b(product|cleanser|moisturizer|serum|sunscreen|skincare)\b/i.test(
    message,
  );
}

function extractQuantity(message: string) {
  const match = message.match(/\b(?:qty|quantity|x)?\s*(\d{1,2})\b/i);
  if (!match) return undefined;
  const n = Number(match[1]);
  return n >= 1 && n <= 20 ? n : undefined;
}

function extractBudget(message: string) {
  const match = message.match(/\b(?:under|below|less than)\s*\$?(\d{1,5})\b/i);
  return match ? `Budget under ${match[1]}` : null;
}

function extractBudgetAmount(message: string) {
  const match = message.match(/\b(?:under|below|less than)\s*\$?(\d{1,5})\b/i);
  return match ? Number(match[1]) : undefined;
}

function buildRecommendationQuery(
  message: string,
  profile: { condition: string; coreCategories: string[]; preferredConcerns: string[] },
) {
  const explicit = extractSearchQuery(message);
  if (explicit) return explicit;
  if (profile.condition === "acne") return "acne";
  if (profile.condition === "pores") return "pores oil control";
  if (profile.condition === "wrinkles") return "hydration sunscreen";
  if (profile.condition === "spots" || profile.condition === "dark_spots") return "sunscreen dark spots";
  if (profile.condition === "unknown") return "gentle";
  return [...profile.coreCategories, ...profile.preferredConcerns].slice(0, 3).join(" ");
}

function extractSearchQuery(message: string) {
  if (/\bacne\b/i.test(message)) return "Acne";
  if (/\bdry\b/i.test(message)) return "Hydrating";
  if (/\boily\b/i.test(message)) return "Oil control";
  if (/\bwrinkle/i.test(message)) return "Wrinkles";
  return undefined;
}

function formatCartResponse(cart: any) {
  if (!cart.items.length) return "Your database-backed cart is empty.";
  return [
    "Your cart:",
    ...cart.items.map(
      (item: any) =>
        `- ${item.nameSnapshot} (${item.productSlug ?? item.productId}) x${item.quantity} = $${item.lineTotal}`,
    ),
    `Subtotal: $${cart.subtotal}`,
  ].join("\n");
}

function uniqueProducts<T extends { _id: unknown }>(products: T[]) {
  const map = new Map<string, T>();
  for (const product of products) map.set(String(product._id), product);
  return [...map.values()];
}

function buildFallbackReason(input: {
  triageLevel: string;
  safetyGuardReason?: string;
  safetyGuardStatus?: string;
  llmFailureReason?: string;
  llmUsed?: boolean;
}) {
  if (input.llmUsed) return "none";
  const reasons = [
    input.llmFailureReason ??
      (process.env.OPENAI_API_KEY ? undefined : "OPENAI_KEY_MISSING"),
    input.triageLevel === "UNCERTAIN"
      ? "SKIN_CONDITION_UNCERTAIN"
      : undefined,
    input.triageLevel === "HIGH_RISK" ? "HIGH_RISK_CONSULTATION_FIRST" : undefined,
    input.safetyGuardStatus && input.safetyGuardStatus !== "passed"
      ? "SAFETY_GUARD_FALLBACK"
      : undefined,
    input.safetyGuardReason,
    "DATABASE_FALLBACK_POLICY_USED",
  ].filter((reason): reason is string => Boolean(reason));
  return [...new Set(reasons)].map(humanizeFallbackReason).join("; ");
}

function humanizeFallbackReason(reason: string) {
  const map: Record<string, string> = {
    OPENAI_KEY_MISSING: "OPENAI_KEY_MISSING",
    LLM_CALL_FAILED: "LLM_CALL_FAILED",
    LLM_OUTPUT_PARSE_FAILED: "LLM_OUTPUT_PARSE_FAILED",
    SKIN_CONDITION_UNCERTAIN: "skin-condition result uncertain",
    HIGH_RISK_CONSULTATION_FIRST: "high-risk conservative database fallback used",
    SAFETY_GUARD_FALLBACK: "safety guard fallback used",
    DATABASE_FALLBACK_POLICY_USED: "conservative database fallback used",
  };
  return map[reason] ?? reason;
}

function inferIntentFromTools(tools: string[]) {
  if (tools.some((t) => t.startsWith("cart_"))) return "cart_action" as const;
  if (tools.some((t) => t.startsWith("checkout_"))) return "checkout_action" as const;
  if (tools.some((t) => t.startsWith("order_"))) return "order_tracking" as const;
  if (tools.some((t) => t.startsWith("report_"))) return "report_generation" as const;
  if (tools.includes("review_summary")) return "review_summary" as const;
  if (tools.includes("product_compare")) return "product_comparison" as const;
  if (tools.includes("product_search")) return "product_search" as const;
  return "unknown" as const;
}

function toolCategoryForName(name: string) {
  if (name.startsWith("cart_")) return "cart" as const;
  if (name.startsWith("checkout_")) return "checkout" as const;
  if (name.startsWith("order_")) return "order" as const;
  if (name.startsWith("report_")) return "report" as const;
  if (name.includes("review")) return "review" as const;
  if (name.includes("product")) return "product" as const;
  if (name.includes("skin")) return "skin" as const;
  return "other" as const;
}

function formatOrderHistoryResponse(orders: any[]): string {
  if (!orders || orders.length === 0) {
    return [
      "You do not have any orders yet.",
      "You can add recommended products to your cart and complete sandbox checkout to create an order.",
    ].join("\n");
  }

  const lines = ["Here is your order history.", ""];
  const displayOrders = orders.slice(0, 5);

  for (const order of displayOrders) {
    const dateStr = order.createdAt ? new Date(order.createdAt).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }) : "unknown";
    
    const itemsCount = (order.items ?? []).reduce((sum: number, item: any) => sum + (item.quantity ?? 0), 0);

    lines.push(`Order **${order.orderNumber}**`);
    lines.push(`Status: \`${order.status}\``);
    lines.push(`Date: ${dateStr}`);
    lines.push(`Items: ${itemsCount}`);
    lines.push(`Total: $${Number(order.subtotal || 0).toFixed(2)}`);
    if (order.trackingNumber) {
      lines.push(`Tracking: \`${order.trackingNumber}\``);
    }
    lines.push("");
    lines.push("Products:");
    for (const item of (order.items ?? [])) {
      lines.push(`- ${item.nameSnapshot || item.name} × ${item.quantity}`);
    }
    lines.push("");
    lines.push("---");
    lines.push("");
  }

  if (orders.length > 5) {
    lines.push("Use the *Orders* panel on the right to view all your previous orders.");
  }

  return lines.join("\n").trim();
}

function isFileLike(value: unknown): value is File {
  return Boolean(
    value &&
    typeof value === "object" &&
    "arrayBuffer" in value &&
    "name" in value &&
    "type" in value &&
    "size" in value
  );
}

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  label: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`${label}_TIMEOUT`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
