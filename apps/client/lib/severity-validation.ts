export function isValidSeverity(value: unknown): boolean {
  if (!value || typeof value !== "string") return false;

  const normalized = value.trim().toLowerCase();

  return [
    "mild",
    "moderate",
    "severe",
    "very severe",
    "very_severe"
  ].includes(normalized);
}

export function isValidConfidence(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1
  );
}

export function shouldShowSeverityConfidence(input: {
  finalSeverity?: unknown;
  confidence?: unknown;
  severityStatus?: unknown;
  safetyTriage?: unknown;
}): boolean {
  if (!isValidSeverity(input.finalSeverity)) return false;
  if (!isValidConfidence(input.confidence)) return false;

  const status = String(input.severityStatus || "").toLowerCase();
  if (
    status.includes("not available") ||
    status.includes("not applicable") ||
    status.includes("unknown") ||
    status.includes("uncertain")
  ) {
    return false;
  }

  return true;
}
