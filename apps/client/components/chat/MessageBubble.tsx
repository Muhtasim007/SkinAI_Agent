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
  xaiImageFile?: File | null;
};

export function cleanPatientViewContent(content: string): string {
  if (!content) return content;
  const lines = content.split("\n");
  const bannedPrefixes = [
    "recommendation mode:",
    "llm attempted:",
    "llm failure reason:",
    "fallback reason:",
    "product source:",
    "gpt/llm used:",
    "database used:",
    "candidate product count:",
    "recommendation profile:",
    "personalization used:",
    "preference matched:",
    "selected product ids:",
    "selected product IDs:",
    "hallucination guard:",
    "safety recommendation guard:",
    "safety reason:",
    "database records created/updated:",
    "database records created:",
    "database record created:",
    "agentactiontrace",
    "agenttoolcall logs",
    "api status:",
    "yolo count:",
    "yolo_count:"
  ];

  const filtered = lines.filter((line) => {
    const lower = line.toLowerCase().trim();
    if (bannedPrefixes.some((p) => lower.startsWith(p))) return false;
    if (lower.includes("database records created") || lower.includes("database record created")) return false;
    return true;
  });

  let result = filtered.join("\n");
  result = result.replace(/\n{3,}/g, "\n\n").trim();
  return result;
}

export function MessageBubble({
  message,
  viewMode = "patient",
  onToggleViewMode,
  isStreaming,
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
          : message.content || (message.role === "assistant" && isStreaming ? "..." : "")}
      </div>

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
              onQuickLook={onQuickLookReport}
              onOpenFullReport={onOpenFullReport}
              onViewHistory={onOpenReports}
            />
          ) : null}

          {message.pendingAction ? (
            <PendingActionCard
              actionId={message.pendingAction.id}
              actionType={message.pendingAction.actionType}
              status={message.pendingAction.status}
              preview={message.pendingAction.preview}
              onApproved={(res) => onApprovedPendingAction?.(message.pendingAction.id, res)}
              onDeclined={() => onDeclinedPendingAction?.(message.pendingAction.id)}
            />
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
