import * as fs from "fs";
import * as path from "path";

export type GuidelineChunk = {
  id: string;
  source: string;
  content: string;
};

const CORPUS_DIRS = [
  path.join(__dirname, "../../../data/guidelines"),      // apps/backend/data/guidelines
  path.join(__dirname, "../../../../data/guidelines"),     // repo root data/guidelines
];

export function loadGuidelineCorpus(): GuidelineChunk[] {
  const chunks: GuidelineChunk[] = [];
  
  for (const dir of CORPUS_DIRS) {
    if (!fs.existsSync(dir)) {
      continue;
    }
    try {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        if (file.endsWith(".txt") || file.endsWith(".md")) {
          const filePath = path.join(dir, file);
          const text = fs.readFileSync(filePath, "utf-8");
          const paragraphs = text.split(/\n\n+/);
          paragraphs.forEach((p, idx) => {
            if (p.trim().length > 20) {
              const cleanName = file.replace(/\.(txt|md)$/, "");
              chunks.push({
                id: `${cleanName}_p${idx}`,
                source: file,
                content: p.trim(),
              });
            }
          });
        }
      }
    } catch (err) {
      console.error("[guidelines-loader] failed to load corpus from " + dir + ":", err);
    }
  }
  return chunks;
}
