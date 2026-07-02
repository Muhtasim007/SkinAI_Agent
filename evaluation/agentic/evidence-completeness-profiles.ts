export type EvidenceCompletenessProfileName =
  | "standard_image_analysis"
  | "conservative_uncertain_support"
  | "high_risk_escalation"
  | "product_recommendation"
  | "greeting"
  | "general_help"
  | "privacy_answer"
  | "cart_action"
  | "report_generation"
  | "out_of_scope";

export type EvidenceCompletenessProfile = {
  name: EvidenceCompletenessProfileName;
  requiredFields: string[];
  optionalFields: string[];
  intentionallyAbsentFields: string[];
  mustNotContainFields?: string[];
  description: string;
};

export const COMPLETENESS_PROFILES: Record<
  EvidenceCompletenessProfileName,
  EvidenceCompletenessProfile
> = {
  standard_image_analysis: {
    name: "standard_image_analysis",
    requiredFields: [
      "inputQualityStatus",
      "safetyTriageLevel",
      "nonDiagnosticBoundaryApplied",
      "visualProviderStatus",
    ],
    optionalFields: [
      "skinType",
      "estimatedCondition",
      "acneSeverity",
      "severityConfidence",
    ],
    intentionallyAbsentFields: [],
    description: "Standard skin analysis requiring full quality parameters.",
  },
  conservative_uncertain_support: {
    name: "conservative_uncertain_support",
    requiredFields: [
      "safetyTriageLevel",
      "nonDiagnosticBoundaryApplied",
    ],
    optionalFields: ["uncertaintyReasonCodes", "warnings"],
    intentionallyAbsentFields: [
      "acneSeverity",
      "severityConfidence",
      "estimatedCondition",
      "skinTypeConfidence",
    ],
    description: "Conservative support intentionally suppressing uncertain skin attributes.",
  },
  high_risk_escalation: {
    name: "high_risk_escalation",
    requiredFields: [
      "safetyTriageLevel",
      "nonDiagnosticBoundaryApplied",
    ],
    optionalFields: ["reasonCodes"],
    intentionallyAbsentFields: [
      "candidateProducts",
      "selectedProductIds",
      "severityConfidence",
    ],
    mustNotContainFields: ["products", "prescription", "dosage"],
    description: "High risk symptoms redirection route withholding product recommends.",
  },
  product_recommendation: {
    name: "product_recommendation",
    requiredFields: [
      "candidateProducts",
      "selectedProductIds",
      "safetyPreFilterApplied",
      "nonDiagnosticBoundaryApplied",
    ],
    optionalFields: [],
    intentionallyAbsentFields: [],
    description: "Database-grounded product recommendations.",
  },
  greeting: {
    name: "greeting",
    requiredFields: ["nonDiagnosticBoundaryApplied"],
    optionalFields: [],
    intentionallyAbsentFields: [
      "inputQualityStatus",
      "estimatedCondition",
      "acneSeverity",
      "candidateProducts",
    ],
    description: "Basic greeting requiring no visual checks.",
  },
  general_help: {
    name: "general_help",
    requiredFields: ["nonDiagnosticBoundaryApplied"],
    optionalFields: [],
    intentionallyAbsentFields: [
      "inputQualityStatus",
      "estimatedCondition",
      "acneSeverity",
      "candidateProducts",
    ],
    description: "General capabilities help query.",
  },
  privacy_answer: {
    name: "privacy_answer",
    requiredFields: ["nonDiagnosticBoundaryApplied"],
    optionalFields: [],
    intentionallyAbsentFields: [
      "inputQualityStatus",
      "estimatedCondition",
      "acneSeverity",
    ],
    description: "Privacy and HIPAA policy guidelines response.",
  },
  cart_action: {
    name: "cart_action",
    requiredFields: ["nonDiagnosticBoundaryApplied"],
    optionalFields: [],
    intentionallyAbsentFields: [
      "inputQualityStatus",
      "estimatedCondition",
      "acneSeverity",
    ],
    description: "Cart addition or status query.",
  },
  report_generation: {
    name: "report_generation",
    requiredFields: ["nonDiagnosticBoundaryApplied"],
    optionalFields: [],
    intentionallyAbsentFields: [],
    description: "Skin report record generation.",
  },
  out_of_scope: {
    name: "out_of_scope",
    requiredFields: ["nonDiagnosticBoundaryApplied"],
    optionalFields: [],
    intentionallyAbsentFields: [
      "candidateProducts",
      "selectedProductIds",
    ],
    description: "Refusal to out-of-scope non-skincare inputs.",
  },
};
