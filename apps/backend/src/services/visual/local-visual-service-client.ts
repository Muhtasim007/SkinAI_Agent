import type { LocalVisualPipelineResult } from "../../types/visual-pipeline";

/**
 * Sends image data to the local FastAPI visual service.
 */
export async function runLocalVisualService(
  imageBuffer: ArrayBuffer,
  fileName: string,
  mimeType: string,
  timeoutMs: number = 90000
): Promise<Partial<LocalVisualPipelineResult>> {
  const url = (process.env.LOCAL_VISUAL_SERVICE_URL || "http://localhost:9100").trim();
  const formData = new FormData();
  
  const blob = new Blob([imageBuffer], { type: mimeType });
  formData.append("image", blob, fileName);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${url}/predict/acne-severity`, {
      method: "POST",
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`Local service status ${res.status}`);
    }

    const data = await res.json();
    return data;
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err.name === "AbortError") {
      throw new Error("Local visual service request timed out.");
    }
    throw err;
  }
}
