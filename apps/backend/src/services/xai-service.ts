import type {
  XaiGradCamResponse,
  XaiLayer,
  XaiMethod,
  XaiTargetClass,
} from "../types/xai";

const DEFAULT_TIMEOUT_MS = 180000;
const DEFAULT_GRADCAM_URL =
  "https://dubbed-machinist-reverend.ngrok-free.dev/xai/acne-severity/gradcam";

export async function requestGradCamXai(input: {
  imageBuffer: Buffer | Uint8Array | ArrayBuffer;
  filename: string;
  mimeType: string;
  method: XaiMethod;
  layer: XaiLayer;
  targetClass: XaiTargetClass;
}): Promise<XaiGradCamResponse> {
  if (process.env.XAI_API_ENABLED === "false") {
    return xaiError("XAI_DISABLED", "Visual explanation service is disabled.");
  }

  const url = process.env.XAI_API_GRADCAM_URL?.trim() || DEFAULT_GRADCAM_URL;
  const timeoutMs = parseTimeout(process.env.XAI_API_TIMEOUT_MS);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const form = new FormData();
    const bytes = normalizeBytes(input.imageBuffer);
    const file = new File([bytes], input.filename || "skinagent-xai-image.jpg", {
      type: input.mimeType || "image/jpeg",
    });
    form.append("image", file);
    form.append("method", input.method);
    form.append("layer", input.layer);
    form.append("target_class", input.targetClass);

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "ngrok-skip-browser-warning": "true",
      },
      body: form,
      signal: controller.signal,
    });

    if (!response.ok) {
      return xaiError(
        "XAI_GENERATION_FAILED",
        "Grad-CAM explanation could not be generated for this image.",
      );
    }

    let json: unknown;
    try {
      json = await response.json();
    } catch {
      return xaiError(
        "XAI_INVALID_RESPONSE",
        "Visual explanation service returned an invalid response.",
      );
    }

    return sanitizeXaiResponse(json);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return xaiError(
        "XAI_SERVICE_UNAVAILABLE",
        "Visual explanation service is currently unavailable. The main skin analysis still works.",
      );
    }
    return xaiError(
      "XAI_SERVICE_UNAVAILABLE",
      "Visual explanation service is currently unavailable. The main skin analysis still works.",
    );
  } finally {
    clearTimeout(timeout);
  }
}

function sanitizeXaiResponse(value: unknown): XaiGradCamResponse {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return xaiError(
      "XAI_INVALID_RESPONSE",
      "Visual explanation service returned an invalid response.",
    );
  }
  const record = value as Record<string, unknown>;
  const response: XaiGradCamResponse = {
    success: record.success === true,
    model: stringValue(record.model),
    method: stringValue(record.method),
    methodKey: stringValue(record.methodKey),
    layer: stringValue(record.layer),
    imageSize: numberValue(record.imageSize),
    targetClass: stringValue(record.targetClass),
    targetClassIndex: numberValue(record.targetClassIndex),
    predictedClass: stringValue(record.predictedClass),
    predictedClassIndex: numberValue(record.predictedClassIndex),
    confidence: numberValue(record.confidence),
    classProbabilities: numberRecord(record.classProbabilities),
    countHead: countHead(record.countHead),
    saliencyAvailable:
      typeof record.saliencyAvailable === "boolean"
        ? record.saliencyAvailable
        : undefined,
    heatmapPngBase64: stringValue(record.heatmapPngBase64),
    overlayPngBase64: stringValue(record.overlayPngBase64),
    originalPngBase64: stringValue(record.originalPngBase64),
    modelInputPreviewPngBase64: stringValue(record.modelInputPreviewPngBase64),
    limitations: stringList(record.limitations),
    privacy: privacyRecord(record.privacy),
  };

  const error = errorRecord(record.error);
  if (error) response.error = error;
  return response;
}

function normalizeBytes(value: Buffer | Uint8Array | ArrayBuffer): ArrayBuffer {
  const source = value instanceof ArrayBuffer ? new Uint8Array(value) : new Uint8Array(value);
  const copy = new Uint8Array(source.byteLength);
  copy.set(source);
  return copy.buffer;
}

function parseTimeout(value: string | undefined) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_TIMEOUT_MS;
}

function xaiError(code: string, message: string): XaiGradCamResponse {
  return {
    success: false,
    error: { code, message },
  };
}

function stringValue(value: unknown) {
  return typeof value === "string" && value ? value : undefined;
}

function numberValue(value: unknown) {
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function numberRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const output: Record<string, number> = {};
  for (const [key, nested] of Object.entries(value)) {
    const number = numberValue(nested);
    if (number !== undefined) output[key] = number;
  }
  return Object.keys(output).length ? output : undefined;
}

function countHead(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  return {
    topCountBin: numberValue(record.topCountBin),
    expectedCountBin: numberValue(record.expectedCountBin),
    countToSeverityDistribution: numberRecord(record.countToSeverityDistribution),
  };
}

function stringList(value: unknown) {
  if (!Array.isArray(value)) return undefined;
  const list = value.map(String).filter(Boolean).slice(0, 20);
  return list.length ? list : undefined;
}

function privacyRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  return {
    rawImageStored: booleanValue(record.rawImageStored),
    base64StoredInDatabase: booleanValue(record.base64StoredInDatabase),
    faceCropStored: booleanValue(record.faceCropStored),
    localPathStored: booleanValue(record.localPathStored),
  };
}

function booleanValue(value: unknown) {
  return typeof value === "boolean" ? value : undefined;
}

function errorRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const record = value as Record<string, unknown>;
  const code = stringValue(record.code);
  const message = stringValue(record.message);
  return code && message ? { code, message } : undefined;
}
