import type { SafetyTriageLevel } from "../types/journal";
import {
  hasConservativeExclusionSignal,
  hasUnsafeActiveSignal,
  isConservativeSupportProduct,
  type CandidateProduct,
} from "./product-validation";
import type { PreferenceSnapshot } from "./preference-service";

export type RecommendationProfile = {
  condition: string;
  skinType?: string;
  severity?: string;
  safetyTriage: SafetyTriageLevel;
  coreCategories: string[];
  optionalCategories: string[];
  preferredConcerns: string[];
  excludedConcerns: string[];
  allowedSafetyProfiles: string[];
  excludedKeywords: string[];
  maxProducts: number;
  explanation: string;
};

export type RankingMetadata = {
  strategy: "condition_aware_safety_first_diversity_ranking";
  categoryQuotaApplied: boolean;
  noveltyPenaltyApplied: boolean;
  recentlyRecommendedProductIds: string[];
  categorySlots: Record<string, string | null>;
};

const strictSupportCategories = new Set(["cleanser", "moisturizer", "sunscreen", "barrier_cream", "lotion"]);

const strictUnsafeKeywords = [
  "acne treatment",
  "active acne products",
  "retinol",
  "retinoid",
  "aha",
  "bha",
  "salicylic",
  "glycolic",
  "lactic acid",
  "benzoyl peroxide",
  "peel",
  "mask",
  "scrub",
  "spot treatment",
  "active serum",
  "exfoliant",
  "exfoliating",
  "strong active",
];

export function normalizeConditionLabel(value?: string | null) {
  const label = String(value ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (!label) return "unknown";
  if (label === "acne") return "acne";
  if (label === "pores" || label === "pore") return "pores";
  if (label === "wrinkle" || label === "wrinkles") return "wrinkles";
  if (label === "spot" || label === "spots") return "spots";
  if (label === "dark_spot" || label === "dark_spots") return "dark_spots";
  if (label === "normal" || label === "healthy") return "normal";
  if (label === "unknown") return "unknown";
  return label;
}

export function getRecommendationProfile(input: {
  skinType?: string;
  condition?: string;
  severity?: string;
  safetyTriage: SafetyTriageLevel;
  userBudget?: number;
  userConcern?: string;
}): RecommendationProfile {
  const condition = normalizeConditionLabel(input.condition);
  const skinType = input.skinType?.toLowerCase();
  const severity = input.severity?.toLowerCase().replace(/\s+/g, "_");
  const safetyTriage = input.safetyTriage;

  if (condition === "unknown" || safetyTriage === "UNCERTAIN") {
    return profile({
      condition,
      skinType,
      severity,
      safetyTriage,
      coreCategories: ["cleanser", "moisturizer", "sunscreen"],
      optionalCategories: [],
      preferredConcerns: ["general", "sensitive_skin", "barrier_support", "uncertain_safe"],
      excludedConcerns: ["acne_support", "dark_spots", "wrinkles", "texture"],
      allowedSafetyProfiles: ["gentle_support", "basic_support"],
      excludedKeywords: strictUnsafeKeywords,
      maxProducts: 3,
      explanation: "conservative support routine because visual result is uncertain",
    });
  }

  if (condition === "acne" && safetyTriage === "HIGH_RISK") {
    return profile({
      condition,
      skinType,
      severity,
      safetyTriage,
      coreCategories: ["cleanser", "moisturizer", "sunscreen"],
      optionalCategories: [],
      preferredConcerns: ["barrier_support", "sensitive_skin", "high_risk_safe", "general"],
      excludedConcerns: ["active_acne_treatment"],
      allowedSafetyProfiles: ["gentle_support", "basic_support"],
      excludedKeywords: strictUnsafeKeywords,
      maxProducts: 3,
      explanation: "consultation-first high-risk supportive routine",
    });
  }

  if (condition === "acne" && safetyTriage === "MODERATE_RISK") {
    return profile({
      condition,
      skinType,
      severity,
      safetyTriage,
      coreCategories: ["cleanser", "moisturizer", "sunscreen"],
      optionalCategories: ["toner", "serum", "gel"],
      preferredConcerns: ["acne_support", "oil_control", "barrier_support"],
      excludedConcerns: ["prescription_style_claims"],
      allowedSafetyProfiles: ["gentle_support", "basic_support", "moderate_acne_support"],
      excludedKeywords: ["cure", "prescription", "high-strength", "aggressive peel"],
      maxProducts: 4,
      explanation: "mild/moderate acne supportive routine",
    });
  }

  if (condition === "pores") {
    return profile({
      condition,
      skinType,
      severity,
      safetyTriage,
      coreCategories: ["cleanser", "moisturizer", "sunscreen"],
      optionalCategories: ["toner", "serum"],
      preferredConcerns: ["pores", "oil_control", "texture"],
      excludedConcerns: safetyTriage === "LOW_RISK" ? [] : ["aggressive_exfoliation"],
      allowedSafetyProfiles:
        safetyTriage === "LOW_RISK"
          ? ["gentle_support", "basic_support", "active_caution"]
          : ["gentle_support", "basic_support"],
      excludedKeywords: safetyTriage === "LOW_RISK" ? [] : strictUnsafeKeywords,
      maxProducts: 4,
      explanation: "pore/oil-control supportive routine",
    });
  }

  if (condition === "wrinkles") {
    return profile({
      condition,
      skinType,
      severity,
      safetyTriage,
      coreCategories: ["cleanser", "moisturizer", "sunscreen"],
      optionalCategories: ["serum", "essence"],
      preferredConcerns: ["wrinkles", "hydration", "barrier_support", "sun_protection"],
      excludedConcerns: ["aggressive_anti_aging_claims"],
      allowedSafetyProfiles:
        safetyTriage === "LOW_RISK"
          ? ["gentle_support", "basic_support", "active_caution"]
          : ["gentle_support", "basic_support"],
      excludedKeywords: safetyTriage === "LOW_RISK" ? ["cure", "guarantee"] : strictUnsafeKeywords,
      maxProducts: 4,
      explanation: "hydration and sun-protection focused supportive routine",
    });
  }

  if (condition === "spots" || condition === "dark_spots") {
    return profile({
      condition,
      skinType,
      severity,
      safetyTriage,
      coreCategories: ["cleanser", "moisturizer", "sunscreen"],
      optionalCategories: ["serum", "toner"],
      preferredConcerns: ["dark_spots", "sun_protection", "barrier_support"],
      excludedConcerns: ["guarantee_claims"],
      allowedSafetyProfiles:
        safetyTriage === "LOW_RISK"
          ? ["gentle_support", "basic_support", "active_caution"]
          : ["gentle_support", "basic_support"],
      excludedKeywords: safetyTriage === "LOW_RISK" ? ["cure", "guarantee"] : strictUnsafeKeywords,
      maxProducts: 4,
      explanation: "sun-protection and gentle brightening-support routine",
    });
  }

  return profile({
    condition,
    skinType,
    severity,
    safetyTriage,
    coreCategories: ["cleanser", "moisturizer", "sunscreen"],
    optionalCategories: [],
    preferredConcerns: skinTypeConcerns(skinType),
    excludedConcerns: [],
    allowedSafetyProfiles: ["gentle_support", "basic_support"],
    excludedKeywords: strictUnsafeKeywords,
    maxProducts: 3,
    explanation: "basic daily skin-support routine",
  });
}

export function rankProductsForRecommendation(input: {
  products: CandidateProduct[];
  profile: RecommendationProfile;
  userBudget?: number;
  recentlyRecommendedProductIds?: string[];
  preferences?: PreferenceSnapshot;
}) {
  const recently = new Set(input.recentlyRecommendedProductIds ?? []);
  const safe = applyPreferenceHardFilters(
    input.products.filter((product) => isProductAllowedForProfile(product, input.profile)),
    input.preferences,
  );
  const maxProducts = applyRoutineComplexityMax(input.profile.maxProducts, input.profile.safetyTriage, input.preferences);
  const scored = safe
    .map((product) => ({
      product,
      score: scoreProduct(product, input.profile, input.userBudget, recently, input.preferences),
    }))
    .sort((a, b) => b.score - a.score || stableTieBreak(a.product.slug ?? String(a.product._id)) - stableTieBreak(b.product.slug ?? String(b.product._id)));

  const selected: CandidateProduct[] = [];
  const categorySlots: Record<string, string | null> = {};
  const used = new Set<string>();

  for (const category of input.profile.coreCategories) {
    const candidate = scored.find(({ product }) => {
      const id = String(product._id);
      return !used.has(id) && categoryMatches(product.productCategory, category);
    })?.product;
    categorySlots[category] = candidate ? String(candidate._id) : null;
    if (candidate) {
      selected.push(candidate);
      used.add(String(candidate._id));
    }
  }

  for (const category of input.profile.optionalCategories) {
    if (selected.length >= maxProducts) break;
    const candidate = scored.find(({ product }) => {
      const id = String(product._id);
      return !used.has(id) && categoryMatches(product.productCategory, category);
    })?.product;
    categorySlots[`optional:${category}`] = candidate ? String(candidate._id) : null;
    if (candidate) {
      selected.push(candidate);
      used.add(String(candidate._id));
    }
  }

  for (const { product } of scored) {
    if (selected.length >= maxProducts) break;
    const id = String(product._id);
    if (used.has(id)) continue;
    selected.push(product);
    used.add(id);
  }

  return {
    rankedProducts: scored.map((x) => x.product),
    selectedProducts: selected.slice(0, maxProducts),
    metadata: {
      strategy: "condition_aware_safety_first_diversity_ranking" as const,
      categoryQuotaApplied: true,
      noveltyPenaltyApplied: recently.size > 0,
      recentlyRecommendedProductIds: [...recently],
      categorySlots,
    },
  };
}

export function isProductAllowedForProfile(product: CandidateProduct, profile: RecommendationProfile) {
  if (!profile.allowedSafetyProfiles.includes(product.safetyProfile ?? "unknown")) return false;
  if (typeof product.stock === "number" && product.stock <= 0) return false;
  if (product.avoidWhenTriage?.includes(profile.safetyTriage)) return false;
  if ((profile.safetyTriage === "UNCERTAIN" || profile.safetyTriage === "HIGH_RISK") && product.isActiveTreatment) return false;
  if (
    (profile.safetyTriage === "UNCERTAIN" || profile.safetyTriage === "HIGH_RISK") &&
    !strictSupportCategories.has(product.productCategory ?? "")
  ) {
    return false;
  }
  if ((profile.safetyTriage === "UNCERTAIN" || profile.safetyTriage === "HIGH_RISK") && !isConservativeSupportProduct(product)) return false;
  if (profile.safetyTriage === "HIGH_RISK" && hasUnsafeActiveSignal(product)) return false;
  if (profile.safetyTriage === "UNCERTAIN" && hasConservativeExclusionSignal(product)) return false;
  const text = searchableText(product);
  if (profile.excludedKeywords.some((keyword) => text.includes(keyword.toLowerCase()))) return false;
  if ((product.concerns ?? []).some((concern) => profile.excludedConcerns.includes(normalizeConcern(concern)))) return false;
  return true;
}

function scoreProduct(
  product: CandidateProduct,
  profile: RecommendationProfile,
  userBudget: number | undefined,
  recently: Set<string>,
  preferences?: PreferenceSnapshot,
) {
  const concerns = new Set((product.concerns ?? []).map(normalizeConcern));
  const tags = new Set((product.tags ?? []).map(normalizeConcern));
  const skinTypes = new Set((product.skinTypes ?? []).map(normalizeConcern));
  let score = 0;

  score += profile.allowedSafetyProfiles.includes(product.safetyProfile ?? "") ? 100 : 0;
  if (profile.skinType && (skinTypes.has(profile.skinType) || skinTypes.has("all") || tags.has(profile.skinType))) score += 18;
  for (const concern of profile.preferredConcerns) {
    if (concerns.has(concern) || tags.has(concern)) score += 12;
  }
  const coreIndex = profile.coreCategories.findIndex((category) => categoryMatches(product.productCategory, category));
  if (coreIndex !== -1) score += 35 - coreIndex * 3;
  const optionalIndex = profile.optionalCategories.findIndex((category) => categoryMatches(product.productCategory, category));
  if (optionalIndex !== -1) score += 14 - optionalIndex * 2;
  if (profile.condition === "wrinkles" || profile.condition === "spots" || profile.condition === "dark_spots") {
    if (product.productCategory === "sunscreen") score += 20;
  }
  if (profile.skinType === "oily" && (tags.has("oil_control") || concerns.has("oil_control") || tags.has("lightweight"))) score += 10;
  if (profile.skinType === "dry" && (tags.has("hydration") || concerns.has("hydration") || concerns.has("barrier_support"))) score += 10;
  if (profile.skinType === "sensitive" && (tags.has("fragrance_free") || concerns.has("sensitive_skin"))) score += 10;
  const budgetMax = typeof preferences?.budgetMax === "number" ? preferences.budgetMax : userBudget;
  const budgetMin = typeof preferences?.budgetMin === "number" ? preferences.budgetMin : undefined;
  if (typeof budgetMax === "number" && typeof product.sellingPrice === "number") {
    score += product.sellingPrice <= budgetMax ? 12 : -28;
  }
  if (typeof budgetMin === "number" && typeof product.sellingPrice === "number") {
    score += product.sellingPrice >= budgetMin ? 3 : -4;
  }
  score += preferenceScore(product, preferences);
  if (typeof product.rating === "number") score += Math.min(6, product.rating);
  if (typeof product.reviewCount === "number") score += Math.min(4, Math.log10(product.reviewCount + 1) * 2);
  if (recently.has(String(product._id))) score -= 35;
  score += stableTieBreak(product.slug ?? String(product._id)) / 100;
  return score;
}

function applyPreferenceHardFilters(products: CandidateProduct[], preferences?: PreferenceSnapshot) {
  if (!preferences) return products;
  const avoid = [...(preferences.avoidedIngredients ?? []), ...(preferences.avoidIngredients ?? []), ...(preferences.knownIrritants ?? [])]
    .map(normalizeConcern)
    .filter(Boolean);
  if (!avoid.length) return products;
  const filtered = products.filter((product) => !avoid.some((term) => searchableText(product).includes(term.replace(/_/g, " "))));
  return filtered.length >= Math.min(3, products.length) ? filtered : products;
}

function applyRoutineComplexityMax(maxProducts: number, triage: SafetyTriageLevel, preferences?: PreferenceSnapshot) {
  if (!preferences?.routineComplexity) return maxProducts;
  if (triage === "HIGH_RISK" || triage === "UNCERTAIN") return Math.min(maxProducts, 3);
  if (preferences.routineComplexity === "minimal") return Math.min(maxProducts, 3);
  if (preferences.routineComplexity === "advanced" && triage === "LOW_RISK") return Math.min(5, Math.max(maxProducts, 4));
  return Math.min(maxProducts, 4);
}

function preferenceScore(product: CandidateProduct, preferences?: PreferenceSnapshot) {
  if (!preferences) return 0;
  const text = searchableText(product);
  const tags = new Set((product.tags ?? []).map(normalizeConcern));
  const ingredients = (product.ingredients ?? []).map((x) => x.toLowerCase());
  let score = 0;

  for (const ingredient of preferences.avoidedIngredients ?? []) {
    if (text.includes(ingredient.toLowerCase())) score -= 30;
  }
  for (const irritant of preferences.knownIrritants ?? []) {
    if (text.includes(irritant.toLowerCase())) score -= 35;
  }
  for (const ingredient of preferences.preferredIngredients ?? []) {
    if (ingredients.some((item) => item.includes(ingredient.toLowerCase())) || text.includes(ingredient.toLowerCase())) score += 8;
  }
  if (preferences.preferredTexture && !["no_preference", "any"].includes(preferences.preferredTexture)) {
    const texture = normalizeConcern(preferences.preferredTexture);
    if (tags.has(texture) || text.includes(texture.replace(/_/g, " "))) score += 12;
  }
  if (preferences.fragrancePreference === "fragrance_free") {
    score += tags.has("fragrance_free") || text.includes("fragrance-free") || text.includes("fragrance free") ? 14 : -8;
    if (text.includes("fragrance") || text.includes("parfum") || text.includes("perfume")) score -= 12;
  }
  if (preferences.preferredCategories?.includes(product.productCategory ?? "")) score += 10;
  if (preferences.blockedCategories?.includes(product.productCategory ?? "")) score -= 40;
  if (preferences.skinSensitivity === "high") {
    score += tags.has("sensitive") || tags.has("sensitive_skin") || text.includes("sensitive") ? 10 : 0;
    if (product.safetyProfile === "active_caution") score -= 16;
  }
  if (preferences.sunscreenPreference && preferences.sunscreenPreference !== "no_preference" && product.productCategory === "sunscreen") {
    const sunscreen = normalizeConcern(preferences.sunscreenPreference);
    if (tags.has(sunscreen) || text.includes(sunscreen)) score += 10;
  }
  return score;
}

function profile(input: RecommendationProfile): RecommendationProfile {
  return input;
}

function skinTypeConcerns(skinType?: string) {
  if (skinType === "oily") return ["general", "barrier_support", "oil_control"];
  if (skinType === "dry") return ["general", "barrier_support", "hydration", "dryness"];
  if (skinType === "combination") return ["general", "barrier_support", "oil_control", "hydration"];
  if (skinType === "sensitive") return ["general", "barrier_support", "sensitive_skin"];
  return ["general", "barrier_support"];
}

function categoryMatches(actual: string | undefined, desired: string) {
  if (actual === desired) return true;
  if (desired === "cleanser") return actual === "face_wash";
  if (desired === "moisturizer") return actual === "barrier_cream" || actual === "lotion" || actual === "balm";
  if (desired === "serum") return actual === "essence" || actual === "gel";
  return false;
}

function normalizeConcern(value: string) {
  return value.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function searchableText(product: CandidateProduct) {
  return [
    product.name,
    product.slug,
    product.description,
    product.productCategory,
    product.safetyProfile,
    ...(product.tags ?? []),
    ...(product.concerns ?? []),
    ...(product.ingredients ?? []),
    ...(product.claims ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function stableTieBreak(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash % 1000;
}
