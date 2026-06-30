import type { LocalVisualPipelineResult } from "../../types/visual-pipeline";

/**
 * Summarizes the output of the local/external visual pipeline
 * using strict non-diagnostic vocabulary.
 */
export async function generatePerceptionSummary(
  visualResult: LocalVisualPipelineResult
): Promise<string> {
  const severity = visualResult.severity || "UNCERTAIN";
  const provider = visualResult.provider || "fallback";
  
  let lesionStr = "Visual concern counts: unavailable.";
  if (visualResult.lesionCounts) {
    const total = visualResult.lesionCounts.total ?? 0;
    lesionStr = `Estimated total visual sign count is ${total} (comedones: ${visualResult.lesionCounts.comedones ?? 0}, papules: ${visualResult.lesionCounts.papules ?? 0}, pustules: ${visualResult.lesionCounts.pustules ?? 0}, nodules: ${visualResult.lesionCounts.nodules ?? 0}).`;
  }

  return `Estimated visual concern severity: ${severity} (processed via ${provider}). ${lesionStr}`;
}
