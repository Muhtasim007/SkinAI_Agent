import type { AcneSeverityGrade, LesionCounts } from "./visual-pipeline";

export type SelectiveDeferralResult = {
  shouldAbstain: boolean;
  riskLevel: "LOW_RISK" | "MODERATE_RISK" | "HIGH_RISK" | "UNCERTAIN";
  reasonCodes: string[];
  recommendationPolicy:
    | "normal_support_allowed"
    | "conservative_support_only"
    | "consultation_first_no_product_push"
    | "retake_image_required";
};
