"use client";

import * as React from "react";
import type { ProductEvidence } from "./ProductEvidenceCard";
import type { ChatBubbleMessage } from "./MessageBubble";
import { MessageBubble } from "./MessageBubble";
import { AnalysisStatusStepper } from "./AnalysisStatusStepper";
import { WelcomeHero } from "./WelcomeHero";
import type { UploadedImageMetadata } from "./UserImageAttachmentCard";

export function ChatWorkspace({
  viewMode,
  onToggleViewMode,
  messages,
  isStreaming,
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
}: {
  viewMode: "patient" | "expert";
  onToggleViewMode: (mode: "patient" | "expert") => void;
  messages: ChatBubbleMessage[];
  isStreaming: boolean;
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
}) {
  const hasSkinAnalysis = messages.some((m) => Boolean(m.skinAnalysis)) || Boolean(skinSummary);

  return (
    <div
      ref={scrollContainerRef}
      className="min-h-0 flex-1 overflow-y-auto"
    >
      <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col gap-4 px-4 py-5 pb-32 sm:px-6">
        {messages.length === 0 ? (
          <WelcomeHero
            hasSkinAnalysis={hasSkinAnalysis}
            onStartScan={onStartScan}
            onAskQuestion={onAskQuestion}
            onGenerateReport={onGenerateReport}
          />
        ) : null}
        <div className="space-y-4">
          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              viewMode={viewMode}
              onToggleViewMode={onToggleViewMode}
              isStreaming={isStreaming}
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
          
          {isStreaming ? (
            <AnalysisStatusStepper
              active={isStreaming}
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
