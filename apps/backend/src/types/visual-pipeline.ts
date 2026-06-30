export type AcneSeverityGrade =
  | "MILD"
  | "MODERATE"
  | "SEVERE"
  | "VERY_SEVERE"
  | "UNCERTAIN";

export type LesionCounts = {
  comedones?: number;
  papules?: number;
  pustules?: number;
  nodules?: number;
  total?: number;
};

export type EvidentialOutput = {
  alpha?: number[];
  evidence?: number[];
  uncertainty?: number;
  expectedProbabilities?: number[];
  method: "evidential_deep_learning" | "temperature_scaling" | "external_api" | "unavailable";
};

export type LocalVisualPipelineResult = {
  success: boolean;
  provider: "local_visual_service" | "external_api" | "fallback";
  modelVersion?: string;
  severity: AcneSeverityGrade;
  condition?: "acne" | "pores" | "wrinkles" | "spots" | "dark_spots" | "normal" | "unknown";
  type?: "combination" | "dry" | "normal" | "oily";
  lesionCounts?: LesionCounts;
  confidence?: number;
  evidential?: EvidentialOutput;
  shouldAbstain: boolean;
  abstentionReasonCodes: string[];
  qualityModifiers?: {
    inputQualityStatus?: "PASS" | "WARNING" | "FAIL" | "UNKNOWN";
    blurRisk?: number;
    lightingRisk?: number;
    framingRisk?: number;
  };
  apiSourceStatus: {
    localVisualService?: "success" | "completed_uncertain" | "failed" | "timeout" | "disabled" | "unavailable";
    externalApi?: "success" | "completed_uncertain" | "failed" | "timeout" | "disabled" | "unavailable";
  };
  safeSummary: string;
  latencyMs?: number;
};
