"use client";

import { cn } from "@/lib/utils";
import { UploadedImageMetadata, UserImageAttachmentCard } from "./UserImageAttachmentCard";
import { OrderHistoryMessage, type OrderSummary } from "./OrderHistoryMessage";
import { SkinAnalysisSummaryCard } from "./SkinAnalysisSummaryCard";
import { ProductRecommendationGrid } from "./ProductRecommendationGrid";
import { RoutineBuilderCard } from "./RoutineBuilderCard";
import { SmartFollowUpChips } from "./SmartFollowUpChips";
import { PreferenceOnboardingCard } from "./PreferenceOnboardingCard";
import { MedicalStyleReportPreview } from "./MedicalStyleReportPreview";
import { RecommendationGroundingCard } from "./RecommendationGroundingCard";
import { AgentActivityTimeline } from "./AgentActivityTimeline";
import type { ProductEvidence } from "./ProductEvidenceCard";
import { PendingActionCard } from "./PendingActionCard";
import { ViewModeToggle } from "./ViewModeToggle";
import { ModelExplainabilityPanel } from "@/components/xai/ModelExplainabilityPanel";
import { DeveloperDetailsPanel } from "./DeveloperDetailsPanel";
import { AssistantThinkingIndicator, AssistantStage } from "./AssistantThinkingIndicator";
import {
  dedupeAttachments,
  getCartAttachmentActionId,
  getCartAttachmentProductId,
  getReportAttachmentId,
} from "@/lib/chat/dedupeAttachments";

export type ChatBubbleMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  imageMetadata?: UploadedImageMetadata | null;
  orders?: OrderSummary[] | null;
  // Rich response payloads:
  skinAnalysis?: any | null;
  skinSummary?: Record<string, unknown> | null;
  uploadMetadata?: UploadedImageMetadata | null;
  safetyTriage?: Record<string, unknown> | null;
  recommendationGrounding?: Record<string, unknown> | null;
  productEvidence?: ProductEvidence[] | null;
  report?: Record<string, unknown> | null;
  trace?: Record<string, unknown> | null;
  personalizationActive?: boolean;
  pendingAction?: any | null;
  attachments?: any[] | null;
  xaiImageFile?: File | null;
};

export function cleanPatientViewContent(content: string): string {
  if (!content) return content;
  const lines = content.split("\n");
  const bannedPrefixes = [
    "recommendation mode",
    "llm attempted",
    "llm failure reason",
    "fallback reason",
    "product source",
    "gpt/llm used",
    "database used",
    "candidate product count",
    "recommendation profile",
    "personalization used",
    "preference matched",
    "selected product id",
    "selected product ids",
    "hallucination guard",
    "safety recommendation guard",
    "safety reason",
    "database records created",
    "database record created",
    "agentactiontrace",
    "agenttoolcall",
    "api status",
    "yolo count",
    "yolo_count"
  ];

  const filtered = lines.filter((line) => {
    const lower = line.toLowerCase().trim();
    if (bannedPrefixes.some((p) => lower.includes(p))) return false;
    return true;
  });

  let result = filtered.join("\n");
  result = result.replace(/\n{3,}/g, "\n\n").trim();
  return result;
}

export function isRenderablePendingAction(action: any) {
  return Boolean(
    action &&
      typeof action === "object" &&
      typeof (action.id ?? action._id) === "string" &&
      typeof action.actionType === "string" &&
      typeof action.status === "string" &&
      action.preview &&
      typeof action.preview === "object",
  );
}

export function MessageBubble({
  message,
  viewMode = "patient",
  onToggleViewMode,
  isStreaming,
  assistantStage,
  addingProductId,
  addedProductIds,
  comparedProductIds,
  onOpenOrdersPanel,
  onAddToCart,
  onCompare,
  onReviewSummary,
  onAddRoutineToCart,
  onFollowUpPrompt,
  onFollowUpAction,
  onOpenPreferences,
  onQuickLookReport,
  onOpenFullReport,
  onOpenReports,
  onToggleDeveloperTrace,
  onApprovedPendingAction,
  onDeclinedPendingAction,
}: {
  message: ChatBubbleMessage;
  viewMode?: "patient" | "expert";
  onToggleViewMode?: (mode: "patient" | "expert") => void;
  isStreaming: boolean;
  assistantStage?: AssistantStage | null;
  addingProductId?: string | null;
  addedProductIds?: Set<string>;
  comparedProductIds?: string[];
  onOpenOrdersPanel?: () => void;
  onAddToCart?: (evidence: ProductEvidence) => void;
  onCompare?: (evidence: ProductEvidence) => void;
  onReviewSummary?: (evidence: ProductEvidence) => void;
  onAddRoutineToCart?: () => void;
  onFollowUpPrompt?: (prompt: string) => void;
  onFollowUpAction?: (action: string, context?: { reportId?: string }) => void;
  onOpenPreferences?: () => void;
  onQuickLookReport?: (reportId: string) => void;
  onOpenFullReport?: (reportId: string) => void;
  onOpenReports?: () => void;
  onToggleDeveloperTrace?: () => void;
  onApprovedPendingAction?: (actionId: string, result: any) => void;
  onDeclinedPendingAction?: (actionId: string) => void;
	}) {
  const pendingAction = isRenderablePendingAction(message.pendingAction)
    ? message.pendingAction
    : null;
  const primaryReportId =
    typeof message.report?.reportId === "string"
      ? message.report.reportId
      : typeof message.report?.id === "string"
      ? message.report.id
      : "";
  const primaryPendingActionId = String(pendingAction?.id ?? pendingAction?._id ?? "");
  const primaryPendingProductId = String(
    pendingAction?.payload?.productId ??
      pendingAction?.payload?.productSlug ??
      pendingAction?.preview?.productName ??
      "",
  );
  const renderableAttachments = dedupeAttachments(message.attachments ?? []).filter((attachment) => {
    if (attachment.type === "report") {
      return getReportAttachmentId(attachment) !== primaryReportId;
    }
    if (attachment.type === "cart_confirmation") {
      const actionId = getCartAttachmentActionId(attachment);
      const productId = getCartAttachmentProductId(attachment);
      return !(actionId && actionId === primaryPendingActionId) && !(productId && productId === primaryPendingProductId);
    }
    return true;
  });
  const cartConfirmationCount =
    renderableAttachments.filter((attachment) => attachment.type === "cart_confirmation").length +
    (pendingAction ? 1 : 0);

  return (
    <div
      className={cn(
        "animate-message-in rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm flex flex-col gap-4",
        message.role === "user"
          ? "ml-auto max-w-[86%] bg-slate-950 text-white shadow-slate-950/10 dark:bg-white dark:text-slate-950"
          : "mr-auto max-w-[88%] border border-slate-200/70 bg-white/82 text-slate-900 backdrop-blur dark:border-slate-800 dark:bg-slate-950/72 dark:text-slate-100",
      )}
    >
      {message.role === "assistant" && onToggleViewMode && (
        <div className="flex items-center justify-between gap-4 border-b border-slate-100/50 pb-2 dark:border-slate-800/50">
          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">SkinAgent AI</span>
          <ViewModeToggle viewMode={viewMode} onChange={onToggleViewMode} />
        </div>
      )}

      <div className="whitespace-pre-wrap">
        {viewMode === "patient" && message.role === "assistant"
          ? cleanPatientViewContent(message.content)
          : message.content}
      </div>

      {message.role === "assistant" && message.content && (
        message.content.includes("Which product should I summarize reviews for?") ||
        message.content.includes("Which products would you like to compare?")
      ) ? (
        <div className="mt-1 rounded-xl border border-slate-200/70 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-900/40 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Quick options</div>
          <div className="flex flex-wrap gap-2">
            {message.content.includes("Which product should I summarize reviews for?") ? (
              <>
                <button
                  type="button"
                  onClick={() => onFollowUpPrompt?.("Summarize reviews for the last recommended products.")}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-teal-300 hover:bg-teal-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  Use last recommended products
                </button>
                <button
                  type="button"
                  onClick={() => onFollowUpPrompt?.("Summarize reviews for my cart items.")}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-teal-300 hover:bg-teal-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  Use cart items
                </button>
                <a
                  href="/search"
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-teal-300 hover:bg-teal-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 flex items-center"
                >
                  Search products
                </a>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onFollowUpPrompt?.("Compare the last recommended products.")}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-teal-300 hover:bg-teal-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  Compare last recommendations
                </button>
                <button
                  type="button"
                  onClick={() => onFollowUpPrompt?.("Compare my cart items.")}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-teal-300 hover:bg-teal-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  Compare cart items
                </button>
                <a
                  href="/search"
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-teal-300 hover:bg-teal-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 flex items-center"
                >
                  Search products
                </a>
              </>
            )}
          </div>
        </div>
      ) : null}

      {message.role === "user" ? (
        <UserImageAttachmentCard metadata={message.imageMetadata} />
      ) : null}

      {message.role === "assistant" && message.orders ? (
        <OrderHistoryMessage orders={message.orders} onOpenOrdersPanel={onOpenOrdersPanel} />
      ) : null}

      {message.role === "assistant" ? (
        <>
          {message.skinSummary ? (
            <>
              <SkinAnalysisSummaryCard
                skinSummary={message.skinSummary}
                uploadMetadata={message.uploadMetadata}
                safetyTriage={message.safetyTriage}
                viewMode={viewMode}
              />
              {viewMode === "expert" ? (
                <ModelExplainabilityPanel
                  skinSummary={message.skinSummary}
                  uploadMetadata={{ inputQuality: message.uploadMetadata?.inputQuality }}
                  safetyTriage={message.safetyTriage}
                  imageFile={message.xaiImageFile}
                  viewMode={viewMode}
                />
              ) : null}
            </>
          ) : null}

          {message.productEvidence && message.productEvidence.length > 0 ? (
            <ProductRecommendationGrid
              evidence={message.productEvidence}
              addingProductId={addingProductId}
              addedProductIds={addedProductIds}
              onAddToCart={onAddToCart || (() => {})}
              onCompare={onCompare || (() => {})}
              onReviewSummary={onReviewSummary || (() => {})}
              highRisk={message.safetyTriage?.level === "HIGH_RISK"}
              viewMode={viewMode}
              safetyTriage={typeof message.safetyTriage?.level === "string" ? message.safetyTriage.level : undefined}
              skinType={typeof message.skinSummary?.type === "string" ? message.skinSummary.type : undefined}
              concerns={typeof message.skinSummary?.condition === "string" ? [message.skinSummary.condition] : undefined}
              comparedProductIds={comparedProductIds}
            />
          ) : null}


          {message.productEvidence && message.productEvidence.length > 0 ? (
            <RoutineBuilderCard
              products={message.productEvidence}
              safetyLevel={typeof message.safetyTriage?.level === "string" ? message.safetyTriage.level : undefined}
              onAddRoutineToCart={onAddRoutineToCart || (() => {})}
            />
          ) : null}

          {message.skinSummary || (message.productEvidence && message.productEvidence.length > 0) ? (
            <SmartFollowUpChips
              safetyLevel={typeof message.safetyTriage?.level === "string" ? message.safetyTriage.level : undefined}
              hasReport={Boolean(message.report)}
              onPrompt={onFollowUpPrompt || (() => {})}
              onAction={(action) => onFollowUpAction?.(action.action, { reportId: message.report?.reportId as string })}
            />
          ) : null}

          {message.skinSummary ? (
            <PreferenceOnboardingCard
              active={Boolean(message.personalizationActive)}
              onOpenPreferences={onOpenPreferences || (() => {})}
            />
          ) : null}

          {message.report ? (
            <MedicalStyleReportPreview
              report={message.report}
              viewMode={viewMode}
              onQuickLook={onQuickLookReport}
              onOpenFullReport={onOpenFullReport}
              onViewHistory={onOpenReports}
            />
          ) : null}

          {pendingAction ? (
            <PendingActionCard
              actionId={pendingAction.id ?? pendingAction._id}
              actionType={pendingAction.actionType}
              status={pendingAction.status}
              preview={pendingAction.preview}
              onApproved={(res) => onApprovedPendingAction?.(pendingAction.id ?? pendingAction._id, res)}
              onDeclined={() => onDeclinedPendingAction?.(pendingAction.id ?? pendingAction._id)}
            />
          ) : null}

          {renderableAttachments.length > 0 ? (
            <div className="space-y-3 w-full">
              {cartConfirmationCount > 1 ? (
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Confirm recommended products
                </div>
              ) : null}
              {renderableAttachments.map((attachment) => {
                if (attachment.type === "cart_confirmation") {
                  const actionId = getCartAttachmentActionId(attachment);
                  const productId = getCartAttachmentProductId(attachment);
                  return (
                    <PendingActionCard
                      key={`cart-confirmation-${actionId || productId}`}
                      actionId={actionId}
                      actionType="cart_add_item"
                      status={attachment.status}
                      preview={{
                        title: "Confirm add to cart",
                        productName: attachment.productName,
                        price: attachment.price,
                        quantity: attachment.quantity,
                        safetyProfile: attachment.safetyProfile,
                      }}
                      onApproved={(res) => onApprovedPendingAction?.(actionId, res)}
                      onDeclined={() => onDeclinedPendingAction?.(actionId)}
                    />
                  );
                }
                if (attachment.type === "report") {
                  const reportId = getReportAttachmentId(attachment);
                  return (
                    <MedicalStyleReportPreview
                      key={`report-${reportId}`}
                      report={attachment}
                      viewMode={viewMode}
                      onQuickLook={onQuickLookReport}
                      onOpenFullReport={onOpenFullReport}
                      onViewHistory={onOpenReports}
                    />
                  );
                }
                if (attachment.type === "ui_action" && attachment.action === "open_report_history") {
                  return (
                    <button
                      key={`ui-action-${attachment.action}-${attachment.href ?? "reports"}`}
                      type="button"
                      onClick={() => onOpenReports?.()}
                      className="w-fit rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100 dark:border-teal-900/60 dark:bg-teal-950/40 dark:text-teal-200"
                    >
                      {attachment.label ?? "Open Report History"}
                    </button>
                  );
                }
                return null;
              })}
            </div>
          ) : null}

          <DeveloperDetailsPanel
            message={message}
            onToggleDeveloperTrace={onToggleDeveloperTrace}
            viewMode={viewMode}
          />
        </>
      ) : null}
    </div>
  );
}
