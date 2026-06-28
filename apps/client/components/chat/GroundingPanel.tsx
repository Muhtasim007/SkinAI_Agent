"use client";

import type { ProductEvidence } from "./ProductEvidenceCard";
import { AgentTraceReplayPanel } from "./AgentTraceReplayPanel";
import { RecommendationGroundingCard } from "./RecommendationGroundingCard";

export function GroundingPanel({
  grounding,
  productEvidence,
  trace,
  onLoadLatestTrace,
}: {
  grounding: Record<string, unknown> | null;
  productEvidence: ProductEvidence[];
  trace: Record<string, unknown> | null;
  onLoadLatestTrace: () => void;
}) {
  return (
    <div>
      <RecommendationGroundingCard grounding={grounding} evidence={productEvidence} />
      <AgentTraceReplayPanel trace={trace} onLoadLatest={onLoadLatestTrace} />
    </div>
  );
}
