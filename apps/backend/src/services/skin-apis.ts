export type SkinConditionResponse = Record<string, unknown> & {
  success?: boolean;
  status?: string;
  task?: string;
  filename?: string;
  predicted_condition?: string;
  condition?: string;
  skin_condition?: string;
  confidence?: number;
  probability?: number;
  probabilities?: Record<string, number>;
  routing?: {
    route_to_acne_severity?: boolean;
    acne_probability?: number;
    acne_route_threshold?: number;
    reason?: string;
  };
  result?: Record<string, unknown>;
};

export type SkinTypeResponse = {
  success: boolean;
  task: string;
  result?: {
    skin_type?: "combination" | "dry" | "normal" | "oily";
    confidence?: number;
    all_probs?: {
      combination: number;
      dry: number;
      normal: number;
      oily: number;
    };
  };
};

export type AcneSeverityResponse = {
  success: boolean;
  condition: "Acne";
  severity: "Mild" | "Moderate" | "Severe" | "VerySevere";
  confidence?: number;
  mode?: string;
  recommendation_policy?: "general_skincare" | "doctor_consultation_suggested";
  cnn?: {
    prediction: "Mild" | "Moderate" | "Severe" | "VerySevere";
    confidence: number;
    probs: {
      Mild: number;
      Moderate: number;
      Severe: number;
      VerySevere: number;
    };
  };
  yolo?: {
    yolo_available: boolean;
    yolo_count: number;
    mean_conf: number;
    sum_conf: number;
    sum_area: number;
  };
  ensemble_probs: {
    Mild: number;
    Moderate: number;
    Severe: number;
    VerySevere: number;
  };
};

/**
 * Privacy-friendly, normalized payload used by our platform.
 * We do NOT store images; we store this JSON only.
 */
export type StoredSkinAnalysis = {
  type?: "combination" | "dry" | "normal" | "oily";
  condition?: "acne" | "pores" | "wrinkles" | "spots" | "dark_spots" | "normal" | "unknown";
  severity?: "Mild" | "Moderate" | "Severe" | "VerySevere";
  recommendation_policy?: "general_skincare" | "doctor_consultation_suggested";
  yolo_count?: number;
  acneSeverityRequired?: boolean;
  routing?: {
    routeToAcneSeverity: boolean;
    acneProbability?: number;
    acneRouteThreshold?: number;
    reason?: string;
  };
  confidence?: {
    type?: number;
    condition?: number;
    severity?: number;
  };
  probs?: {
    type?: NonNullable<NonNullable<SkinTypeResponse["result"]>["all_probs"]>;
    condition?: Record<string, number>;
    severity?: AcneSeverityResponse["ensemble_probs"];
  };
  apiSourceStatus: {
    skinType: "success" | "failed" | "not_called" | "unknown";
    skinCondition: "success" | "failed" | "not_called" | "unknown";
    acneSeverity: "success" | "failed" | "not_called" | "unknown";
  };
  visualFailureReasons?: {
    skinType?: string;
    skinCondition?: string;
    acneSeverity?: string;
  };
  rawResponseShape?: {
    skinTypeKeys?: string[];
    skinConditionKeys?: string[];
    acneSeverityKeys?: string[];
  };
};

export type NormalizedSkinConditionResponse = {
  estimatedCondition: StoredSkinAnalysis["condition"] | null;
  conditionConfidence: number | null;
  probabilities: Record<string, number>;
  routeToAcneSeverity: boolean;
  acneProbability: number | null;
  acneRouteThreshold: number;
  routingReason?: string;
  apiStatus: "success" | "failed" | "not_called" | "unknown";
  rawResponseShape: string[];
  failureReason?: string;
};

const DEFAULTS = {
  conditionUrl:
    "https://grandkid-prison-stagnate.ngrok-free.dev/skin-condition",
  skinTypeUrl: "https://suds-isolated-repave.ngrok-free.dev/predict/skin-type",
  acneSeverityUrl:
    "https://yard-maimed-throwback.ngrok-free.dev/predict/acne-severity",
};

export async function analyzeSkinFromImage(input: {
  filename: string;
  bytes: Uint8Array;
  contentType: string;
}): Promise<StoredSkinAnalysis> {
  const conditionUrl = (
    process.env.SKIN_API_CONDITION_URL || DEFAULTS.conditionUrl
  ).trim();
  const skinTypeUrl = (
    process.env.SKIN_API_SKIN_TYPE_URL || DEFAULTS.skinTypeUrl
  ).trim();
  const acneSeverityUrl = (
    process.env.SKIN_API_ACNE_SEVERITY_URL || DEFAULTS.acneSeverityUrl
  ).trim();

  // Create a copy backed by a standard ArrayBuffer (avoids SharedArrayBuffer typing issues).
  const bytesCopy = Uint8Array.from(input.bytes);
  const blob = new Blob([bytesCopy], { type: input.contentType });

  const conditionForm = new FormData();
  conditionForm.append("file", blob, input.filename);

  const skinTypeForm = new FormData();
  skinTypeForm.append("file", blob, input.filename);

  const severityForm = new FormData();
  // This API uses `image` instead of `file`
  severityForm.append("image", blob, input.filename);

  const [conditionFetch, skinTypeFetch] = await Promise.all([
    fetchJsonSafe<SkinConditionResponse>(conditionUrl, conditionForm, 45000),
    fetchJsonSafe<SkinTypeResponse>(skinTypeUrl, skinTypeForm, 45000),
  ]);

  const conditionRes = conditionFetch.ok ? conditionFetch.data : undefined;
  const normalizedCondition = normalizeSkinConditionResponse(
    conditionFetch.ok ? conditionFetch.data : undefined,
    conditionFetch.ok ? "success" : "failed",
    conditionFetch.ok ? undefined : conditionFetch.error,
  );
  const skinTypeRes = skinTypeFetch.ok ? skinTypeFetch.data : undefined;
  const visualFailureReasons: StoredSkinAnalysis["visualFailureReasons"] = {
    skinCondition: normalizedCondition.failureReason,
    skinType: skinTypeFetch.ok ? undefined : skinTypeFetch.error,
  };
  const rawResponseShape: StoredSkinAnalysis["rawResponseShape"] = {
    skinConditionKeys: normalizedCondition.rawResponseShape,
    skinTypeKeys: skinTypeFetch.ok ? responseShapeKeys(skinTypeFetch.data) : undefined,
  };

  let acneSeverityRes: AcneSeverityResponse | undefined;
  let acneSeverityStatus: StoredSkinAnalysis["apiSourceStatus"]["acneSeverity"] =
    "not_called";

  if (shouldCallAcneSeverity(normalizedCondition)) {
    const severityFetch = await fetchJsonSafe<AcneSeverityResponse>(
      acneSeverityUrl,
      severityForm,
      60000,
    );
    if (severityFetch.ok) {
      acneSeverityRes = severityFetch.data;
      acneSeverityStatus = "success";
      rawResponseShape.acneSeverityKeys = responseShapeKeys(severityFetch.data);
    } else {
      acneSeverityStatus = "failed";
      visualFailureReasons.acneSeverity = severityFetch.error;
    }
  }

  return normalize(normalizedCondition, skinTypeRes, acneSeverityRes, {
    skinCondition: normalizedCondition.apiStatus,
    skinType: skinTypeFetch.ok ? "success" : "failed",
    acneSeverity: acneSeverityStatus,
  }, visualFailureReasons, rawResponseShape);
}

export function normalizeSkinConditionResponse(
  raw: unknown,
  fetchStatus: "success" | "failed" | "not_called" | "unknown" = "unknown",
  fetchError?: string,
): NormalizedSkinConditionResponse {
  const rawRecord = isRecord(raw) ? raw : {};
  const result = isRecord(rawRecord.result) ? rawRecord.result : {};
  const probabilities = normalizeProbabilities(
    pickRecord(rawRecord.probabilities) ?? pickRecord(result.probabilities) ?? pickRecord(result.all_probs) ?? pickRecord(rawRecord.all_probs) ?? {},
  );
  const routing = pickRecord(rawRecord.routing) ?? pickRecord(result.routing) ?? {};
  const acneRouteThreshold = toNumber(routing.acne_route_threshold) ?? 0.35;
  const explicitAcneProbability =
    toNumber(routing.acne_probability) ??
    toNumber(probabilities.Acne) ??
    toNumber(probabilities.acne);
  const acneProbability = explicitAcneProbability ?? 0;
  const rawCondition =
    pickString(rawRecord.predicted_condition) ??
    pickString(rawRecord.condition) ??
    pickString(rawRecord.skin_condition) ??
    pickString(result.predicted_condition) ??
    pickString(result.condition) ??
    pickString(result.skin_condition) ??
    null;
  let estimatedCondition = normalizeConditionLabel(rawCondition);
  let failureReason = fetchError;

  if (fetchStatus === "success" && !estimatedCondition) {
    estimatedCondition = "unknown";
    failureReason =
      "Skin-condition API succeeded, but no supported condition label was parsed.";
  }

  const routeToAcneSeverity =
    routing.route_to_acne_severity === true ||
    (pickRecord(result.routing)?.route_to_acne_severity === true) ||
    acneProbability >= acneRouteThreshold;

  return {
    estimatedCondition,
    conditionConfidence:
      toNumber(rawRecord.confidence) ??
      toNumber(result.confidence) ??
      toNumber(rawRecord.probability) ??
      null,
    probabilities,
    routeToAcneSeverity,
    acneProbability: explicitAcneProbability ?? null,
    acneRouteThreshold,
    routingReason: pickString(routing.reason),
    apiStatus: fetchStatus,
    rawResponseShape: responseShapeKeys(raw),
    failureReason,
  };
}

function normalize(
  conditionRes: NormalizedSkinConditionResponse,
  skinTypeRes: SkinTypeResponse | undefined,
  acneSeverityRes?: AcneSeverityResponse,
  apiSourceStatus?: StoredSkinAnalysis["apiSourceStatus"],
  visualFailureReasons?: StoredSkinAnalysis["visualFailureReasons"],
  rawResponseShape?: StoredSkinAnalysis["rawResponseShape"],
): StoredSkinAnalysis {
  const yoloCount = acneSeverityRes?.yolo?.yolo_count;
  const normalizedCondition = conditionRes.estimatedCondition ?? "unknown";
  const acneSeverityRequired = shouldCallAcneSeverity(conditionRes);

  return {
    type: skinTypeRes?.result?.skin_type,
    condition: normalizedCondition,
    severity: acneSeverityRequired ? acneSeverityRes?.severity : undefined,
    recommendation_policy:
      acneSeverityRequired ? acneSeverityRes?.recommendation_policy : undefined,
    yolo_count: yoloCount,
    acneSeverityRequired,
    routing: {
      routeToAcneSeverity: conditionRes.routeToAcneSeverity,
      acneProbability: conditionRes.acneProbability ?? undefined,
      acneRouteThreshold: conditionRes.acneRouteThreshold,
      reason: conditionRes.routingReason,
    },
    confidence: {
      type: skinTypeRes?.result?.confidence,
      condition: conditionRes.conditionConfidence ?? undefined,
      severity: acneSeverityRequired ? acneSeverityRes?.confidence : undefined,
    },
    probs: {
      type: skinTypeRes?.result?.all_probs,
      condition: conditionRes.probabilities,
      severity: acneSeverityRequired ? acneSeverityRes?.ensemble_probs : undefined,
    },
    apiSourceStatus: apiSourceStatus ?? {
      skinType: "unknown",
      skinCondition: "unknown",
      acneSeverity: "unknown",
    },
    visualFailureReasons: compactRecord(visualFailureReasons),
    rawResponseShape: compactRecord(rawResponseShape),
  };
}

function clamp01(n: number) {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

async function fetchJsonSafe<T>(
  url: string,
  form: FormData,
  timeoutMs = 8000,
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { accept: "application/json" },
      body: form,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        ok: false,
        error: `skin_api_error ${res.status} ${res.statusText}${text ? `: ${text}` : ""}`,
      };
    }
    const data = await res.json() as T;
    return { ok: true, data };
  } catch (err: any) {
    clearTimeout(timeoutId);
    return {
      ok: false,
      error: err.name === "AbortError" ? "SKIN_API_TIMEOUT" : (err.message || String(err)),
    };
  }
}

function shouldCallAcneSeverity(conditionRes: NormalizedSkinConditionResponse) {
  return (
    conditionRes.estimatedCondition === "acne" ||
    (conditionRes.acneProbability ?? 0) >= conditionRes.acneRouteThreshold ||
    conditionRes.routeToAcneSeverity === true
  );
}

function responseShapeKeys(value: unknown) {
  const keys: string[] = [];
  collectShapeKeys(value, "", keys);
  return keys.slice(0, 40);
}

function collectShapeKeys(value: unknown, prefix: string, keys: string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    keys.push(path);
    if (nested && typeof nested === "object" && !Array.isArray(nested)) {
      collectShapeKeys(nested, path, keys);
    }
  }
}

function compactRecord<T extends Record<string, unknown> | undefined>(
  value: T,
): T | undefined {
  if (!value) return undefined;
  const entries = Object.entries(value).filter(([, nested]) => nested !== undefined);
  return entries.length ? (Object.fromEntries(entries) as T) : undefined;
}

function normalizeConditionLabel(raw: string | null): StoredSkinAnalysis["condition"] | null {
  if (!raw?.trim()) return null;
  const label = raw.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (label === "acne") return "acne";
  if (label === "pores" || label === "pore") return "pores";
  if (label === "wrinkles" || label === "wrinkle") return "wrinkles";
  if (label === "spots" || label === "spot") return "spots";
  if (label === "dark_spots" || label === "darkspots") return "dark_spots";
  if (label === "normal" || label === "healthy") return "normal";
  if (label === "unknown") return "unknown";
  return null;
}

function normalizeProbabilities(raw: Record<string, unknown>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw)) {
    const n = toNumber(value);
    if (n === undefined) continue;
    out[key] = clamp01(n);
    const normalizedKey = key.toLowerCase();
    out[normalizedKey] = clamp01(n);
  }
  return out;
}

function pickRecord(value: unknown): Record<string, unknown> | undefined {
  return isRecord(value) ? value : undefined;
}

function pickString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function toNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
