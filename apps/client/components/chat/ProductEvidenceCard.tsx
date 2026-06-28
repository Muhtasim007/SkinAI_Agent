"use client";

export type ProductEvidence = {
  productId: string;
  productSlug?: string;
  productName: string;
  price: number;
  reasonSelected: string;
  relevantSkinAnalysisSignal: string;
  relevantUserConstraint: string;
  reviewEvidence?: string;
  safetyCaution: string;
  databaseValidationStatus: string;
  category?: string;
  safetyProfile?: string;
  skinTypeMatch?: string;
  conditionConcernMatch?: string;
  coreRoutineRole?: string;
  /** Optional list of key ingredients — shown as color-coded chips in product cards */
  ingredients?: string[];
};


export function ProductEvidenceCard({ evidence }: { evidence: ProductEvidence }) {
  return (
    <div className="rounded-md border p-3 text-xs">
      <div className="text-sm font-medium">{evidence.productName}</div>
      <div className="mt-1 text-zinc-500">{evidence.productSlug ?? evidence.productId}</div>
      <dl className="mt-2 grid gap-1">
        <div>Price: ${evidence.price}</div>
        <div>Reason: {evidence.reasonSelected}</div>
        <div>Category: {evidence.category ?? "database product"}</div>
        <div>Routine role: {evidence.coreRoutineRole ?? "optional"}</div>
        <div>Safety profile: {evidence.safetyProfile ?? "unknown"}</div>
        <div>Skin type match: {evidence.skinTypeMatch ?? "general"}</div>
        <div>Concern match: {evidence.conditionConcernMatch ?? "general support"}</div>
        <div>Signal: {evidence.relevantSkinAnalysisSignal || "not provided"}</div>
        <div>Constraint: {evidence.relevantUserConstraint}</div>
        <div>Reviews: {evidence.reviewEvidence ?? "not loaded"}</div>
        <div>Caution: {evidence.safetyCaution}</div>
        <div>Validation: {evidence.databaseValidationStatus}</div>
      </dl>
    </div>
  );
}
