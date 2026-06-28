import { Hono } from "hono";
import { createAuditLog } from "../services/audit-log-service";
import { requestGradCamXai } from "../services/xai-service";
import type { XaiLayer, XaiMethod, XaiTargetClass } from "../types/xai";

const XAI_MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const methods = ["gradcam", "gradcamplusplus", "eigencam"] as const;
const layers = ["last_stage", "second_last_stage"] as const;
const targetClasses = ["predicted", "Mild", "Moderate", "Severe", "Very Severe"] as const;

export const xaiRoutes = new Hono();

xaiRoutes.post("/xai/gradcam", async (c) => {
  const { userId } = c.get("auth");
  const body = await c.req.parseBody();
  const rawImage = body.image || body.file;
  const isFileLike =
    rawImage &&
    typeof rawImage === "object" &&
    "arrayBuffer" in rawImage &&
    "name" in rawImage &&
    "type" in rawImage;
  const image = isFileLike ? (rawImage as File) : undefined;

  if (!image) {
    return c.json(
      {
        success: false,
        error: {
          code: "XAI_INVALID_IMAGE",
          message: "A valid image file is required to generate visual explanation.",
        },
      },
      400,
    );
  }
  if (!image.type.startsWith("image/")) {
    return c.json(
      {
        success: false,
        error: {
          code: "XAI_INVALID_IMAGE",
          message: "A valid image file is required to generate visual explanation.",
        },
      },
      400,
    );
  }
  if (image.size > XAI_MAX_IMAGE_BYTES) {
    return c.json(
      {
        success: false,
        error: {
          code: "XAI_IMAGE_TOO_LARGE",
          message: "Image file is too large for visual explanation.",
        },
      },
      413,
    );
  }

  const method = parseEnum(body.method, methods, "gradcam");
  const layer = parseEnum(body.layer, layers, "last_stage");
  const targetClass = parseEnum(body.targetClass, targetClasses, "predicted");
  if (!method || !layer || !targetClass) {
    return c.json(
      {
        success: false,
        error: {
          code: "XAI_INVALID_OPTIONS",
          message: "Invalid visual explanation options.",
        },
      },
      400,
    );
  }

  const result = await requestGradCamXai({
    imageBuffer: await image.arrayBuffer(),
    filename: image.name || "skinagent-xai-image.jpg",
    mimeType: image.type || "image/jpeg",
    method: method as XaiMethod,
    layer: layer as XaiLayer,
    targetClass: targetClass as XaiTargetClass,
  });

  await createAuditLog({
    userId,
    eventType: "XAI_GRADCAM_REQUESTED",
    c,
    metadata: {
      method,
      layer,
      targetClass,
      predictedClass: result.predictedClass,
      confidence: result.confidence,
      saliencyAvailable: result.saliencyAvailable,
      generatedAt: new Date().toISOString(),
      externalService: "colab-ngrok-xai",
      storedImage: false,
      storedHeatmap: false,
    },
  });

  return c.json(result, result.success ? 200 : 200);
});

function parseEnum<T extends readonly string[]>(
  value: unknown,
  allowed: T,
  fallback: T[number],
) {
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value !== "string") return undefined;
  return allowed.includes(value) ? value : undefined;
}
