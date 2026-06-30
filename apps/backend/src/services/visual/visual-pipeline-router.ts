import { analyzeSkinFromImage } from "../skin-apis";
import { runLocalVisualService } from "./local-visual-service-client";
import type { LocalVisualPipelineResult, AcneSeverityGrade } from "../../types/visual-pipeline";

/**
 * Executes the visual analysis pipeline, routing to either the local visual service
 * or falling back to external visual APIs.
 */
export async function runVisualPipeline(input: {
  imageFile: {
    name: string;
    type: string;
    buffer: any;
  };
  inputQuality?: Record<string, unknown>;
  userId?: string;
  conversationId?: string;
}): Promise<LocalVisualPipelineResult> {
  const start = Date.now();
  const localEnabled = process.env.LOCAL_VISUAL_SERVICE_ENABLED === "true";
  const localTimeout = Number(process.env.LOCAL_VISUAL_SERVICE_TIMEOUT_MS) || 90000;
  const providerConfig = process.env.VISUAL_PIPELINE_PROVIDER || "external";

  let localSuccess = false;
  let localResult: any = null;
  let localStatus: any = localEnabled ? "disabled" : "disabled";

  let externalSuccess = false;
  let externalResult: any = null;
  let externalStatus: any = "disabled";

  const debugLog = (msg: string, extra?: any) => {
    if (process.env.DEBUG_IMAGE_UPLOAD === "true") {
      console.log(`[visual-pipeline-router] ${msg}`, extra || "");
    }
  };

  debugLog("Routing visual pipeline request", {
    fileName: input.imageFile.name,
    mimeType: input.imageFile.type,
    localEnabled,
    providerConfig
  });

  const executeLocal = async () => {
    if (!localEnabled) {
      localStatus = "disabled";
      return;
    }
    try {
      debugLog("Invoking local visual service...");
      const res = await runLocalVisualService(
        input.imageFile.buffer,
        input.imageFile.name,
        input.imageFile.type,
        localTimeout
      );
      
      debugLog("Local visual service returned result", res);
      localResult = res;
      if (res && res.success) {
        localSuccess = true;
        localStatus = res.severity === "UNCERTAIN" ? "completed_uncertain" : "success";
      } else if (res && (res as any).errorCode === "MODEL_WEIGHTS_MISSING") {
        localStatus = "unavailable";
      } else {
        localStatus = "failed";
      }
    } catch (err: any) {
      console.error("[visual-pipeline-router] Local visual service call failed:", err.message || String(err));
      localStatus = err.message?.includes("timed out") ? "timeout" : "failed";
    }
  };

  const executeExternal = async () => {
    try {
      debugLog("Invoking external visual APIs...");
      const bytes = new Uint8Array(input.imageFile.buffer);
      const extAnalysis = await analyzeSkinFromImage({
        filename: input.imageFile.name,
        bytes,
        contentType: input.imageFile.type
      });

      debugLog("External visual APIs returned analysis", extAnalysis);
      externalResult = extAnalysis;
      const isConditionOk = extAnalysis.apiSourceStatus.skinCondition === "success";
      const isTypeOk = extAnalysis.apiSourceStatus.skinType === "success";

      if (isConditionOk || isTypeOk) {
        externalSuccess = true;
        const hasUncertainResults = !extAnalysis.severity || extAnalysis.condition === "unknown" || extAnalysis.type === undefined;
        externalStatus = hasUncertainResults ? "completed_uncertain" : "success";
      } else {
        externalStatus = "failed";
      }
    } catch (err: any) {
      console.error("[visual-pipeline-router] External API call failed:", err.message || String(err));
      externalStatus = err.message?.includes("timed out") ? "timeout" : "failed";
    }
  };

  // Resolve based on configured visual provider routing plan
  if (providerConfig === "external") {
    await executeExternal();
  } else if (providerConfig === "local") {
    await executeLocal();
  } else if (providerConfig === "local_then_external") {
    await executeLocal();
    if (!localSuccess) {
      debugLog("Local visual service unavailable, falling back to external API.");
      await executeExternal();
    }
  } else if (providerConfig === "external_then_local") {
    await executeExternal();
    if (!externalSuccess) {
      debugLog("External visual APIs failed, falling back to local service.");
      await executeLocal();
    }
  } else {
    // Default fallback provider
    await executeExternal();
  }

  const severityMap: Record<string, AcneSeverityGrade> = {
    "Mild": "MILD",
    "Moderate": "MODERATE",
    "Severe": "SEVERE",
    "VerySevere": "VERY_SEVERE"
  };

  let finalResult: LocalVisualPipelineResult;

  if (externalSuccess && (providerConfig === "external" || !localSuccess)) {
    const mappedSeverity = externalResult.severity ? severityMap[externalResult.severity] : undefined;
    finalResult = {
      success: true,
      provider: "external_api",
      modelVersion: "external-skin-apis",
      severity: mappedSeverity || "UNCERTAIN",
      condition: externalResult.condition,
      type: externalResult.type,
      confidence: externalResult.confidence?.severity ?? externalResult.confidence?.condition ?? undefined,
      lesionCounts: externalResult.yolo_count !== undefined ? { total: externalResult.yolo_count } : undefined,
      shouldAbstain: mappedSeverity === undefined || mappedSeverity === "VERY_SEVERE" || externalResult.recommendation_policy === "doctor_consultation_suggested",
      abstentionReasonCodes: mappedSeverity === undefined ? ["EXTERNAL_API_UNCERTAIN_RESULT"] : [],
      evidential: {
        method: "external_api",
        uncertainty: undefined
      },
      apiSourceStatus: {
        localVisualService: localStatus,
        externalApi: externalStatus
      },
      safeSummary: `External API estimated condition: ${externalResult.condition ?? "unknown"} with severity: ${externalResult.severity ?? "unknown"}.`
    };
  } else if (localSuccess) {
    finalResult = {
      success: true,
      provider: "local_visual_service",
      modelVersion: localResult.modelVersion || "local-edl-acne-v0",
      severity: localResult.severity || "UNCERTAIN",
      condition: "acne",
      type: "oily",
      confidence: localResult.confidence,
      lesionCounts: localResult.lesionCounts,
      shouldAbstain: localResult.shouldAbstain ?? false,
      abstentionReasonCodes: localResult.abstentionReasonCodes ?? [],
      evidential: localResult.evidential,
      apiSourceStatus: {
        localVisualService: localStatus,
        externalApi: externalStatus
      },
      safeSummary: `Local visual service estimated severity: ${localResult.severity || "unknown"}.`
    };
  } else {
    finalResult = {
      success: false,
      provider: "fallback",
      severity: "UNCERTAIN",
      shouldAbstain: true,
      abstentionReasonCodes: localStatus === "unavailable" ? ["MODEL_UNAVAILABLE"] : ["INFERENCE_FAILED"],
      apiSourceStatus: {
        localVisualService: localStatus,
        externalApi: externalStatus
      },
      safeSummary: "Visual skin analysis was unavailable or timed out."
    };
  }

  finalResult.latencyMs = Date.now() - start;
  return finalResult;
}
