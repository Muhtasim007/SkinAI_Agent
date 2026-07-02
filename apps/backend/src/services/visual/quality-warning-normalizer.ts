export function normalizeInputQuality(input: any): {
  status: "PASS" | "WARNING" | "FAIL";
  warnings: string[];
} {
  if (!input) {
    return { status: "PASS", warnings: [] };
  }

  // Support both direct and nested structure:
  // input.status, input.quality?.status, input.skinAnalysis?.inputQuality?.status, etc.
  let rawStatus = "";
  let rawWarnings: any = [];

  if (input.quality && typeof input.quality === "object") {
    rawStatus = input.quality.status || "";
    rawWarnings = input.quality.warnings || [];
  } else {
    rawStatus = input.status || "";
    rawWarnings = input.warnings || [];
  }

  // Fallbacks if not found yet
  if (!rawStatus && input.inputQuality) {
    return normalizeInputQuality(input.inputQuality);
  }
  if (!rawStatus && input.skinAnalysis) {
    return normalizeInputQuality(input.skinAnalysis.inputQuality);
  }

  // Normalize status to PASS, WARNING, FAIL
  let status: "PASS" | "WARNING" | "FAIL" = "PASS";
  const normStatus = String(rawStatus).toUpperCase().trim();
  if (normStatus === "WARNING") {
    status = "WARNING";
  } else if (normStatus === "FAIL") {
    status = "FAIL";
  }

  // Parse and normalize warnings array
  let warningsList: string[] = [];
  if (typeof rawWarnings === "string") {
    warningsList = rawWarnings.split(",").map(w => w.trim());
  } else if (Array.isArray(rawWarnings)) {
    warningsList = rawWarnings.map(w => String(w).trim());
  }

  const dedupedWarnings = new Set<string>();
  for (const w of warningsList) {
    if (!w) continue;
    // Strip "Warnings:" prefix if present
    let clean = w.replace(/^warnings:\s*/i, "").trim();
    // Strip leading/trailing punctuation if clean
    if (clean) {
      dedupedWarnings.add(clean);
    }
  }

  return {
    status,
    warnings: Array.from(dedupedWarnings),
  };
}
