import { createHash } from "crypto";
import { stripForbiddenReportFields } from "./privacy";

export function buildReportHash(safeReportJson: unknown): string {
  const stripped = stripForbiddenReportFields(safeReportJson);
  return createHash("sha256").update(stableStringify(stripped)).digest("hex");
}

function stableStringify(value: unknown): string {
  if (value == null) return JSON.stringify(value);
  if (typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, nested]) => nested !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries
    .map(([key, nested]) => `${JSON.stringify(key)}:${stableStringify(nested)}`)
    .join(",")}}`;
}
