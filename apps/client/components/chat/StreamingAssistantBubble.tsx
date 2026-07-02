import React, { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { useSmoothTextReveal } from "@/hooks/useSmoothTextReveal";
import { AssistantThinkingIndicator, AssistantStage } from "./AssistantThinkingIndicator";
import { cleanPatientViewContent, ChatBubbleMessage, isRenderablePendingAction } from "./MessageBubble";
import { ViewModeToggle } from "./ViewModeToggle";
import { SkinAnalysisSummaryCard } from "./SkinAnalysisSummaryCard";
import { ModelExplainabilityPanel } from "@/components/xai/ModelExplainabilityPanel";
import { ProductRecommendationGrid } from "./ProductRecommendationGrid";
import { RoutineBuilderCard } from "./RoutineBuilderCard";
import { SmartFollowUpChips } from "./SmartFollowUpChips";
import { PreferenceOnboardingCard } from "./PreferenceOnboardingCard";
import { MedicalStyleReportPreview } from "./MedicalStyleReportPreview";
import { PendingActionCard } from "./PendingActionCard";
import { DeveloperDetailsPanel } from "./DeveloperDetailsPanel";
import type { ProductEvidence } from "./ProductEvidenceCard";
import {
  dedupeAttachments,
  getCartAttachmentActionId,
  getCartAttachmentProductId,
  getReportAttachmentId,
} from "@/lib/chat/dedupeAttachments";

type StreamingAssistantBubbleProps = {
  viewMode: "patient" | "expert";
  onToggleViewMode: (mode: "patient" | "expert") => void;
  stage: AssistantStage;
  streamBuffer: string;
  finalMessage?: ChatBubbleMessage | null;
  revealMode: "thinking" | "streaming" | "revealing" | "done";
  onRevealComplete: (finalMsg: ChatBubbleMessage) => void;
  
  // Forwarded actions for cards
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
};

export function StreamingAssistantBubble({
  viewMode,
  onToggleViewMode,
  stage,
  streamBuffer,
  finalMessage,
  revealMode,
  onRevealComplete,
  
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
}: StreamingAssistantBubbleProps) {
  
  // Clean final text for Patient View if applicable
  const targetText = finalMessage
    ? (viewMode === "patient" ? cleanPatientViewContent(finalMessage.content) : finalMessage.content)
    : "";
  const pendingAction = isRenderablePendingAction(finalMessage?.pendingAction)
    ? finalMessage?.pendingAction
    : null;
  const primaryReportId =
    typeof finalMessage?.report?.reportId === "string"
      ? finalMessage.report.reportId
      : typeof finalMessage?.report?.id === "string"
      ? finalMessage.report.id
      : "";
  const primaryPendingActionId = String(pendingAction?.id ?? pendingAction?._id ?? "");
  const primaryPendingProductId = String(
    pendingAction?.payload?.productId ??
      pendingAction?.payload?.productSlug ??
      pendingAction?.preview?.productName ??
      "",
  );
  const renderableAttachments = dedupeAttachments(finalMessage?.attachments ?? []).filter((attachment) => {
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

  // Trigger typewriter reveal hook
  const { displayText, isRevealing, finish } = useSmoothTextReveal(targetText, {
    enabled: revealMode === "revealing" && viewMode !== "expert",
    minChunkSize: 8,
    maxChunkSize: 24,
    intervalMs: 24,
    maxDurationMs: 4500,
  });

  // Keep track of complete reveal state
  const onRevealCompleteRef = useRef(onRevealComplete);
  const finalMessageRef = useRef(finalMessage);
  
  useEffect(() => {
    onRevealCompleteRef.current = onRevealComplete;
    finalMessageRef.current = finalMessage;
  }, [onRevealComplete, finalMessage]);

  // Handle auto-completion of reveal
  useEffect(() => {
    if (revealMode === "revealing" && !isRevealing && finalMessageRef.current) {
      onRevealCompleteRef.current(finalMessageRef.current);
    }
    if (revealMode === "done" && finalMessageRef.current) {
      onRevealCompleteRef.current(finalMessageRef.current);
    }
  }, [revealMode, isRevealing]);

  // Delay attachments until 600ms into typewriter reveal
  const [showAttachments, setShowAttachments] = useState(false);
  useEffect(() => {
    if (revealMode === "revealing") {
      const timer = setTimeout(() => {
        setShowAttachments(true);
      }, 600);
      return () => clearTimeout(timer);
    } else if (revealMode === "done") {
      setShowAttachments(true);
    } else {
      setShowAttachments(false);
    }
  }, [revealMode]);

  // Render text content depending on active mode
  let renderedText = "";
  if (revealMode === "streaming") {
    renderedText = viewMode === "patient" ? cleanPatientViewContent(streamBuffer) : streamBuffer;
  } else if (revealMode === "revealing") {
    renderedText = viewMode === "expert" ? targetText : displayText;
  }

  return (
    <div
      onClick={isRevealing ? finish : undefined}
      className={cn(
        "animate-message-in rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm flex flex-col gap-4 mr-auto max-w-[88%] border border-slate-200/70 bg-white/82 text-slate-900 backdrop-blur dark:border-slate-800 dark:bg-slate-950/72 dark:text-slate-100",
        isRevealing && "cursor-pointer select-none hover:border-teal-500/30 transition-colors"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4 border-b border-slate-100/50 pb-2 dark:border-slate-800/50">
        <span className="text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">SkinAgent AI</span>
        <ViewModeToggle viewMode={viewMode} onChange={onToggleViewMode} />
      </div>

      {/* Body text / Thinking Indicator */}
      <div className="whitespace-pre-wrap">
        {revealMode === "thinking" ? (
          <AssistantThinkingIndicator stage={stage} viewMode={viewMode} />
        ) : (
          renderedText
        )}
      </div>

      {/* Attachments & Cards (Rendered with delay for typewriter transitions) */}
      {showAttachments && finalMessage && (
        <>
          {finalMessage.skinSummary ? (
            <>
              <SkinAnalysisSummaryCard
                skinSummary={finalMessage.skinSummary}
                uploadMetadata={finalMessage.uploadMetadata}
                safetyTriage={finalMessage.safetyTriage}
                viewMode={viewMode}
              />
              {viewMode === "expert" ? (
                <ModelExplainabilityPanel
                  skinSummary={finalMessage.skinSummary}
                  uploadMetadata={{ inputQuality: finalMessage.uploadMetadata?.inputQuality }}
                  safetyTriage={finalMessage.safetyTriage}
                  imageFile={finalMessage.xaiImageFile}
                  viewMode={viewMode}
                />
              ) : null}
            </>
          ) : null}

          {finalMessage.productEvidence && finalMessage.productEvidence.length > 0 ? (
            <ProductRecommendationGrid
              evidence={finalMessage.productEvidence}
              addingProductId={addingProductId}
              addedProductIds={addedProductIds}
              onAddToCart={onAddToCart || (() => {})}
              onCompare={onCompare || (() => {})}
              onReviewSummary={onReviewSummary || (() => {})}
              highRisk={finalMessage.safetyTriage?.level === "HIGH_RISK"}
              viewMode={viewMode}
              safetyTriage={typeof finalMessage.safetyTriage?.level === "string" ? finalMessage.safetyTriage.level : undefined}
              skinType={typeof finalMessage.skinSummary?.type === "string" ? finalMessage.skinSummary.type : undefined}
              concerns={typeof finalMessage.skinSummary?.condition === "string" ? [finalMessage.skinSummary.condition] : undefined}
              comparedProductIds={comparedProductIds}
            />
          ) : null}

          {finalMessage.productEvidence && finalMessage.productEvidence.length > 0 ? (
            <RoutineBuilderCard
              products={finalMessage.productEvidence}
              safetyLevel={typeof finalMessage.safetyTriage?.level === "string" ? finalMessage.safetyTriage.level : undefined}
              onAddRoutineToCart={onAddRoutineToCart || (() => {})}
            />
          ) : null}

          {finalMessage.skinSummary || (finalMessage.productEvidence && finalMessage.productEvidence.length > 0) ? (
            <SmartFollowUpChips
              safetyLevel={typeof finalMessage.safetyTriage?.level === "string" ? finalMessage.safetyTriage.level : undefined}
              hasReport={Boolean(finalMessage.report)}
              onPrompt={onFollowUpPrompt || (() => {})}
              onAction={(action) => onFollowUpAction?.(action.action, { reportId: finalMessage.report?.reportId as string })}
            />
          ) : null}

          {finalMessage.skinSummary ? (
            <PreferenceOnboardingCard
              active={Boolean(finalMessage.personalizationActive)}
              onOpenPreferences={onOpenPreferences || (() => {})}
            />
          ) : null}

          {finalMessage.report ? (
            <MedicalStyleReportPreview
              report={finalMessage.report}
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
            message={finalMessage}
            onToggleDeveloperTrace={onToggleDeveloperTrace}
            viewMode={viewMode}
          />
        </>
      )}
    </div>
  );
}
