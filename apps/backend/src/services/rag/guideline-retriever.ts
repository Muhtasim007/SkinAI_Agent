import { loadGuidelineCorpus } from "./guideline-corpus-loader";
import type { GuidelineChunk } from "./guideline-corpus-loader";

export function retrieveGuidelines(query: string, limit = 3): GuidelineChunk[] {
  const corpus = loadGuidelineCorpus();
  if (corpus.length === 0) {
    return [];
  }

  const queryTerms = query
    .toLowerCase()
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2);

  if (queryTerms.length === 0) {
    return corpus.slice(0, limit);
  }

  const scored = corpus.map((chunk) => {
    let score = 0;
    const lowerContent = chunk.content.toLowerCase();
    for (const term of queryTerms) {
      if (lowerContent.includes(term)) {
        score += 1;
        // Boost exact matching word counts
        const matches = lowerContent.split(term).length - 1;
        score += matches * 0.2;
      }
    }
    return { chunk, score };
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.chunk)
    .slice(0, limit);
}
