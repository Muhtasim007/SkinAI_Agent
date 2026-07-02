export type SkinSupportContext = {
  concern?: "acne" | "dryness" | "oiliness" | "sensitivity" | "spots" | "wrinkles" | "unknown";
  duration?: string;
  symptoms?: string[];
  painOrSwelling?: boolean;
  irritationOrBurning?: boolean;
  pregnancyOrBreastfeeding?: boolean | "unknown";
  knownAllergies?: string[];
  currentProducts?: string[];
  skinTypeSelfReported?: string;
  preference?: "gentle" | "budget" | "minimal" | "fragrance_free" | "unknown";
};
