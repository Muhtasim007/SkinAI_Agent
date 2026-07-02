"use client";

import * as React from "react";
import type { ProductEvidence } from "./ProductEvidenceCard";
import type { ChatBubbleMessage } from "./MessageBubble";
import { MessageBubble } from "./MessageBubble";
import { AnalysisStatusStepper } from "./AnalysisStatusStepper";
import { WelcomeHero } from "./WelcomeHero";
import type { UploadedImageMetadata } from "./UserImageAttachmentCard";
import { isHiddenPatientDebugMessage } from "@/lib/chat/debug-message-filter";
import { removeFalseGenericImageFailures } from "@/lib/chat/removeFalseGenericFailures";
import { dedupeMessagesById } from "@/lib/chat/mergeMessages";

import { AssistantStage } from "./AssistantThinkingIndicator";
import { StreamingAssistantBubble } from "./StreamingAssistantBubble";

export function ChatWorkspace({
  viewMode,
  onToggleViewMode,
  messages,
  isStreaming,
  assistantStage,
  skinSummary,
  uploadMetadata,
  safetyTriage,
  recommendationGrounding,
  productEvidence,
  addingProductId,
  addedProductIds,
  comparedProductIds,
  report,
  trace,
  personalizationActive,
  messagesEndRef,
  scrollContainerRef,
  onToggleDeveloperTrace,
  onStartScan,
  onAskQuestion,
  onGenerateReport,
  onQuickLookReport,
  onOpenFullReport,
  onOpenReports,
  onOpenPreferences,
  onFollowUpPrompt,
  onFollowUpAction,
  onAddRoutineToCart,
  onAddToCart,
  onCompare,
  onReviewSummary,
  onApprovedPendingAction,
  onDeclinedPendingAction,
  pendingAssistant,
  onRevealComplete,
}: {
  viewMode: "patient" | "expert";
  onToggleViewMode: (mode: "patient" | "expert") => void;
  messages: ChatBubbleMessage[];
  isStreaming: boolean;
  assistantStage?: AssistantStage | null;
  skinSummary: Record<string, unknown> | null;
  uploadMetadata?: UploadedImageMetadata | null;
  safetyTriage: Record<string, unknown> | null;
  recommendationGrounding: Record<string, unknown> | null;
  productEvidence: ProductEvidence[];
  addingProductId?: string | null;
  addedProductIds?: Set<string>;
  comparedProductIds?: string[];
  report: Record<string, unknown> | null;
  trace?: Record<string, unknown> | null;
  personalizationActive?: boolean;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  onToggleDeveloperTrace?: () => void;
  onStartScan: () => void;
  onAskQuestion: () => void;
  onGenerateReport: () => void;
  onQuickLookReport: (reportId: string) => void;
  onOpenFullReport: (reportId: string) => void;
  onOpenReports: () => void;
  onOpenPreferences: () => void;
  onFollowUpPrompt: (prompt: string) => void;
  onFollowUpAction: (action: string) => void;
  onAddRoutineToCart: () => void;
  onAddToCart: (evidence: ProductEvidence) => void;
  onCompare: (evidence: ProductEvidence) => void;
  onReviewSummary: (evidence: ProductEvidence) => void;
  onApprovedPendingAction?: (actionId: string, result: any) => void;
  onDeclinedPendingAction?: (actionId: string) => void;
  pendingAssistant?: {
    tempId: string;
    requestId: string;
    stage: AssistantStage;
    streamBuffer: string;
    finalMessage?: ChatBubbleMessage | null;
    revealMode: "thinking" | "streaming" | "revealing" | "done";
  } | null;
  onRevealComplete: (finalMsg: ChatBubbleMessage) => void;
}) {
  const visibleMessages = React.useMemo(() => {
    const filtered = messages.filter((message) => !isHiddenPatientDebugMessage(message));
    return dedupeMessagesById(removeFalseGenericImageFailures(filtered));
  }, [messages]);

  const hasSkinAnalysis = visibleMessages.some((m) => Boolean(m.skinAnalysis)) || Boolean(skinSummary);

  if (process.env.NODE_ENV !== "production") {
    const ids = visibleMessages.map(m => m.id || (m as any)._id || (m as any).tempId).filter(Boolean);
    const duplicates = ids.filter((item, index) => ids.indexOf(item) !== index);
    if (duplicates.length > 0) {
      console.warn("[ChatWorkspace] Duplicate message keys detected:", duplicates);
    }
  }

  return (
    <div
      ref={scrollContainerRef}
      className="min-h-0 flex-1 overflow-y-auto"
    >
      <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col gap-4 px-4 py-5 pb-32 sm:px-6">
        {visibleMessages.length === 0 ? (
          <WelcomeHero
            hasSkinAnalysis={hasSkinAnalysis}
            onStartScan={onStartScan}
            onAskQuestion={onAskQuestion}
            onGenerateReport={onGenerateReport}
          />
        ) : null}
        <div className="space-y-4">
          {visibleMessages.map((message, index) => (
              <MessageBubble
                key={message.id ?? (message as any)._id ?? (message as any).tempId ?? `${message.role}-${(message as any).createdAt}-${index}`}
                message={message}
              viewMode={viewMode}
              onToggleViewMode={onToggleViewMode}
              isStreaming={isStreaming}
              assistantStage={assistantStage}
              addingProductId={addingProductId}
              addedProductIds={addedProductIds}
              comparedProductIds={comparedProductIds}
              onOpenOrdersPanel={() => onFollowUpAction("open_orders")}
              onAddToCart={onAddToCart}
              onCompare={onCompare}
              onReviewSummary={onReviewSummary}
              onAddRoutineToCart={onAddRoutineToCart}
              onFollowUpPrompt={onFollowUpPrompt}
              onFollowUpAction={onFollowUpAction}
              onOpenPreferences={onOpenPreferences}
              onQuickLookReport={onQuickLookReport}
              onOpenFullReport={onOpenFullReport}
              onOpenReports={onOpenReports}
              onToggleDeveloperTrace={onToggleDeveloperTrace}
              onApprovedPendingAction={onApprovedPendingAction}
              onDeclinedPendingAction={onDeclinedPendingAction}
            />
          ))}

          {pendingAssistant && pendingAssistant.revealMode !== "done" && (
            <StreamingAssistantBubble
              viewMode={viewMode}
              onToggleViewMode={onToggleViewMode}
              stage={pendingAssistant.stage}
              streamBuffer={pendingAssistant.streamBuffer}
              finalMessage={pendingAssistant.finalMessage}
              revealMode={pendingAssistant.revealMode}
              onRevealComplete={onRevealComplete}
              addingProductId={addingProductId}
              addedProductIds={addedProductIds}
              comparedProductIds={comparedProductIds}
              onOpenOrdersPanel={() => onFollowUpAction("open_orders")}
              onAddToCart={onAddToCart}
              onCompare={onCompare}
              onReviewSummary={onReviewSummary}
              onAddRoutineToCart={onAddRoutineToCart}
              onFollowUpPrompt={onFollowUpPrompt}
              onFollowUpAction={onFollowUpAction}
              onOpenPreferences={onOpenPreferences}
              onQuickLookReport={onQuickLookReport}
              onOpenFullReport={onOpenFullReport}
              onOpenReports={onOpenReports}
              onToggleDeveloperTrace={onToggleDeveloperTrace}
              onApprovedPendingAction={onApprovedPendingAction}
              onDeclinedPendingAction={onDeclinedPendingAction}
            />
          )}
          
          {Boolean(isStreaming || (pendingAssistant && pendingAssistant.revealMode !== "done")) && viewMode === "expert" ? (
            <AnalysisStatusStepper
              active={Boolean(isStreaming || (pendingAssistant && pendingAssistant.revealMode !== "done"))}
              complete={hasSkinAnalysis}
              safetyTriage={safetyTriage}
            />
          ) : null}
          
          <div ref={messagesEndRef} />
        </div>
      </div>
    </div>
  );
}
