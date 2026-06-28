const FORBIDDEN_KEYS = new Set([
  "rawimage",
  "base64",
  "objecturl",
  "object_url",
  "facecrop",
  "face_crop",
  "localfilepath",
  "local_file_path",
  "fullimagebinary",
  "full_image_binary",
  "binary",
  "bytes",
  "buffer",
  "path",
]);

export const FORBIDDEN_REPORT_FIELDS = [
  "raw image",
  "base64",
  "object URL",
  "face crop image",
  "local file path",
  "full image binary",
];

export function sanitizeForPersistence(value: unknown, depth = 0): unknown {
  if (depth > 6) return "[truncated]";
  if (value == null) return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") {
    if (value.startsWith("data:image/")) return "[redacted_image_data_url]";
    if (value.startsWith("blob:")) return "[redacted_object_url]";
    if (value.length > 2000) return `${value.slice(0, 2000)}...[truncated]`;
    return value;
  }
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (Array.isArray(value)) {
    return value.slice(0, 50).map((x) => sanitizeForPersistence(x, depth + 1));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (isForbiddenKey(key)) continue;
      out[key] = sanitizeForPersistence(nested, depth + 1);
    }
    return out;
  }
  return String(value);
}

export function stripForbiddenReportFields<T>(value: T): T {
  return sanitizeForPersistence(value) as T;
}

function isForbiddenKey(key: string) {
  const normalized = key.replace(/[^a-zA-Z0-9_]/g, "").toLowerCase();
  if (key === "imageStored") return false;
  return FORBIDDEN_KEYS.has(normalized);
}
