import { retrieveGuidelines } from "./guideline-retriever";

export type GuidelineVerificationResult = {
  status:
    | "verified"
    | "partially_verified"
    | "not_configured"
    | "failed";
  verifiedClaimCount: number;
  unverifiedClaimCount: number;
  citationIds: string[];
  rewritten: boolean;
  warnings: string[];
};

export async function verifyGuidelines(
  draftText: string,
  userQuery: string
): Promise<GuidelineVerificationResult> {
  const chunks = retrieveGuidelines(userQuery, 3);
  if (chunks.length === 0) {
    return {
      status: "not_configured",
      verifiedClaimCount: 0,
      unverifiedClaimCount: 0,
      citationIds: [],
      rewritten: false,
      warnings: ["GUIDELINE_CORPUS_NOT_CONFIGURED"],
    };
  }

  // Simple rule-based verifications against chunks content
  const lowerDraft = draftText.toLowerCase();
  const citationIds: string[] = [];
  let verifiedCount = 0;
  let unverifiedCount = 0;

  // Split into sentences for claim checks
  const claims = draftText
    .split(/[.!?]+/)
    .map((c) => c.trim())
    .filter((c) => c.length > 15);

  for (const claim of claims) {
    const claimLower = claim.toLowerCase();
    let isSentenceVerified = false;

    for (const chunk of chunks) {
      // Basic overlap checking
      const overlapWords = claimLower
        .split(/\s+/)
        .filter((w) => w.length > 4 && chunk.content.toLowerCase().includes(w));
      
      if (overlapWords.length >= 3) {
        isSentenceVerified = true;
        if (!citationIds.includes(chunk.id)) {
          citationIds.push(chunk.id);
        }
      }
    }

    if (isSentenceVerified) {
      verifiedCount++;
    } else {
      unverifiedCount++;
    }
  }

  return {
    status: unverifiedCount === 0 ? "verified" : "partially_verified",
    verifiedClaimCount: verifiedCount,
    unverifiedClaimCount: unverifiedCount,
    citationIds,
    rewritten: false,
    warnings: [],
  };
}
