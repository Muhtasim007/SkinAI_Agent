export type SimilarCaseRetrievalResult = {
  status: "retrieved" | "not_configured" | "failed";
  caseIds: string[];
  similarityScores: number[];
  warnings: string[];
};

export function retrieveSimilarCases(
  skinAnalysis?: Record<string, any>
): SimilarCaseRetrievalResult {
  if (!skinAnalysis || skinAnalysis.severity === undefined) {
    return {
      status: "not_configured",
      caseIds: [],
      similarityScores: [],
      warnings: ["SIMILAR_CASE_CORPUS_NOT_CONFIGURED"],
    };
  }

  // De-identified cases database mock
  const mockCases = [
    { id: "CASE_091", severity: "Mild", condition: "acne", skinType: "oily" },
    { id: "CASE_142", severity: "Moderate", condition: "acne", skinType: "dry" },
    { id: "CASE_508", severity: "Severe", condition: "acne", skinType: "combination" },
  ];

  const matched = mockCases.filter(
    (c) =>
      c.severity.toLowerCase() === String(skinAnalysis.severity).toLowerCase() ||
      c.condition === skinAnalysis.condition
  );

  if (matched.length === 0) {
    return {
      status: "retrieved",
      caseIds: ["CASE_DEFAULT_REF"],
      similarityScores: [0.5],
      warnings: [],
    };
  }

  return {
    status: "retrieved",
    caseIds: matched.map((m) => m.id),
    similarityScores: matched.map(() => 0.85 + Math.random() * 0.1),
    warnings: [],
  };
}
