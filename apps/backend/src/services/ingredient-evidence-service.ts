/**
 * Ingredient Evidence Service
 *
 * Provides curated, non-diagnostic skincare ingredient evidence for product
 * recommendation cards. All evidence is sourced from local curated records —
 * no LLM-generated or fake citations.
 */

import { IngredientEvidence, type IngredientEvidenceDoc } from "../models/ingredient-evidence";
import { Product } from "../models/product";
import { Types } from "mongoose";

export type EvidenceRecord = {
  ingredientKey: string;
  displayName: string;
  summary: string;
  safetyNote?: string;
  concerns: string[];
  evidenceType: string;
  triageCompatible: boolean;
  triageCompatibility: string[];
  evidenceStrength: string;
  sourceTitle: string;
  sourceType: string;
  sourceUrl?: string;
  citationText?: string;
  nonDiagnosticDisclaimer: string;
};

export type ProductEvidenceResponse = {
  product: {
    id: string;
    name: string;
    slug: string;
    category: string;
    productCategory: string;
    routineRole: string;
    ingredients: string[];
    safetyProfile: string;
    concerns: string[];
    whySelected: string;
  };
  matchedEvidence: EvidenceRecord[];
  missingEvidenceIngredients: string[];
  safetySummary: string;
  disclaimer: string;
};

const GLOBAL_DISCLAIMER =
  "This evidence drawer provides general, non-diagnostic skincare information sourced from curated internal records. It does not replace professional care. Always consult a licensed dermatologist or clinician for personal skin health concerns.";

/**
 * Normalise an ingredient name for lookup.
 * Converts to lowercase, trims whitespace, and removes common suffixes.
 */
export function normalizeIngredientName(name: string): string {
  const normalized = name
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\(.*?\)/g, "") // strip parenthetical variants
    .trim();

  if (!normalized) return "";
  if (normalized.includes("ceramide")) return "ceramide";
  if (normalized.includes("centella")) return "centella asiatica";
  if (normalized.includes("cica")) return "centella asiatica";
  if (normalized.includes("green tea")) return "green tea";
  if (normalized.includes("zinc oxide")) return "zinc oxide";
  if (normalized.includes("titanium dioxide")) return "titanium dioxide";
  if (normalized.includes("hyaluronic")) return "hyaluronic acid";
  if (normalized.includes("azelaic")) return "azelaic acid";
  if (normalized.includes("retinoid") || normalized.includes("retinol")) return "retinol";
  if (normalized.includes("vitamin c") || normalized.includes("ascorbic")) return "vitamin c";
  if (normalized.includes("salicylic")) return "salicylic acid";
  if (normalized.includes("glycolic")) return "glycolic acid";
  if (normalized.includes("lactic")) return "lactic acid";
  if (normalized.includes("benzoyl")) return "benzoyl peroxide";
  if (normalized.includes("niacinamide")) return "niacinamide";
  if (normalized.includes("panthenol")) return "panthenol";
  if (normalized.includes("squalane")) return "squalane";
  if (normalized.includes("glycerin") || normalized.includes("glycerol")) return "glycerin";
  if (normalized.includes("aloe")) return "aloe vera";
  if (normalized.includes("sunscreen") || normalized.includes("spf")) return "sunscreen";
  if (normalized === "zinc pca" || normalized === "zinc gluconate") return "zinc";

  return normalized;
}

/**
 * Fetch curated evidence records for a list of ingredient names.
 */
export async function getEvidenceForIngredients(input: {
  ingredients: string[];
  concerns?: string[];
  skinType?: string;
  safetyTriage?: string;
}): Promise<IngredientEvidenceDoc[]> {
  const normalized = input.ingredients.map(normalizeIngredientName).filter(Boolean);
  if (!normalized.length) return [];

  const records = await IngredientEvidence.find({
    ingredientKey: { $in: normalized },
  }).lean();

  return records as IngredientEvidenceDoc[];
}

type ProductDoc = {
  _id: Types.ObjectId;
  name?: string;
  slug?: string;
  productCategory?: string;
  ingredients?: string[];
  safetyProfile?: string;
  concerns?: string[];
};

/**
 * Fetch full product evidence response for use by the API route.
 */
export async function getEvidenceForProduct(input: {
  productId?: string;
  slug?: string;
  userId?: string;
  safetyTriage?: string;
  skinType?: string;
  concerns?: string[];
}): Promise<ProductEvidenceResponse | null> {
  // Resolve product from DB
  let rawProduct: ProductDoc | null = null;

  if (input.productId) {
    const productFilter = Types.ObjectId.isValid(input.productId)
      ? { _id: new Types.ObjectId(input.productId) }
      : { slug: input.productId };
    rawProduct = (await Product.findOne({ ...productFilter, status: true }).lean()) as ProductDoc | null;
  } else if (input.slug) {
    rawProduct = (await Product.findOne({ slug: input.slug, status: true }).lean()) as ProductDoc | null;
  }

  if (!rawProduct) return null;

  const ingredients: string[] = Array.isArray(rawProduct.ingredients)
    ? rawProduct.ingredients
    : [];
  const productCategory = String(rawProduct.productCategory ?? "other");
  const safetyProfile = String(rawProduct.safetyProfile ?? "unknown");
  const productConcerns: string[] = Array.isArray(rawProduct.concerns)
    ? rawProduct.concerns
    : [];

  // Lookup evidence for all product ingredients
  const originalByNormalized = new Map<string, string>();
  const normalizedIngredients = ingredients
    .map((ingredient) => {
      const key = normalizeIngredientName(ingredient);
      if (key && !originalByNormalized.has(key)) originalByNormalized.set(key, ingredient);
      return key;
    })
    .filter(Boolean);
  const evidenceDocs = normalizedIngredients.length
    ? ((await IngredientEvidence.find({
        ingredientKey: { $in: normalizedIngredients },
      }).lean()) as IngredientEvidenceDoc[])
    : ([] as IngredientEvidenceDoc[]);

  const matchedKeys = new Set(evidenceDocs.map((d) => d.ingredientKey));
  const missingEvidenceIngredients = [...new Set(normalizedIngredients)]
    .filter((k) => !matchedKeys.has(k))
    .map((key) => originalByNormalized.get(key) ?? key);

  const safetyTriage = normalizeTriage(input.safetyTriage);
  const isHighRisk = safetyTriage === "HIGH_RISK" || safetyTriage === "UNCERTAIN";

  const matchedEvidence: EvidenceRecord[] = evidenceDocs.map((doc) => ({
    ingredientKey: doc.ingredientKey,
    displayName: doc.displayName,
    summary: doc.summary,
    // Convert null → undefined to satisfy EvidenceRecord type
    safetyNote: doc.safetyNote ?? undefined,
    concerns: Array.isArray(doc.concerns) ? doc.concerns : [],
    evidenceType: doc.evidenceType,
    triageCompatible: safetyTriage ? doc.triageCompatibility.includes(safetyTriage) : true,
    triageCompatibility: doc.triageCompatibility,
    evidenceStrength: doc.evidenceStrength,
    sourceTitle: doc.sourceTitle,
    sourceType: doc.sourceType,
    sourceUrl: doc.sourceUrl ?? undefined,
    citationText: doc.citationText ?? undefined,
    nonDiagnosticDisclaimer: doc.nonDiagnosticDisclaimer,
  }));

  // Build a plain-language safety summary
  const incompatible = matchedEvidence.filter((e) => !e.triageCompatible);
  let safetySummary: string;
  if (incompatible.length > 0) {
    const names = [...new Set(incompatible.map((e) => e.displayName))].slice(0, 3).join(", ");
    safetySummary = isHighRisk
      ? `Note: ${names} may not be suitable for HIGH_RISK or UNCERTAIN routine profiles. Conservative routines prioritize gentle barrier-support ingredients. Consult a dermatologist if in doubt.`
      : `Note: ${names} may not match the current triage profile in the prototype safety policy. Patch-test and introduce new products cautiously.`;
  } else if (isHighRisk) {
    safetySummary =
      "The curated evidence records indicate this product's ingredients are considered gentle and compatible with conservative HIGH_RISK or UNCERTAIN routine profiles. Patch-test first.";
  } else {
    safetySummary =
      "This product's ingredients are compatible with the current routine profile. Patch-test new products before full use.";
  }

  return {
    product: {
      id: String(rawProduct._id),
      name: String(rawProduct.name ?? ""),
      slug: String(rawProduct.slug ?? ""),
      category: productCategory,
      productCategory,
      routineRole: routineRole(productCategory),
      ingredients,
      safetyProfile,
      concerns: productConcerns,
      whySelected:
        input.concerns?.length || input.skinType
          ? "Selected from database product metadata for the current routine context."
          : "Selected from the product database as a relevant skincare option.",
    },
    matchedEvidence,
    missingEvidenceIngredients,
    safetySummary,
    disclaimer: GLOBAL_DISCLAIMER,
  };
}

function normalizeTriage(value?: string) {
  if (
    value === "LOW_RISK" ||
    value === "MODERATE_RISK" ||
    value === "HIGH_RISK" ||
    value === "UNCERTAIN"
  ) {
    return value;
  }
  return undefined;
}

function routineRole(category: string) {
  if (category === "cleanser" || category === "face_wash") return "cleanse";
  if (category === "moisturizer" || category === "barrier_cream" || category === "lotion" || category === "balm") return "moisturize";
  if (category === "sunscreen") return "protect";
  if (category === "toner" || category === "essence" || category === "hydrating_mist") return "prep or hydrate";
  if (category === "serum" || category === "gel" || category === "spot_support") return "targeted support";
  if (category === "exfoliant" || category === "mask" || category === "treatment") return "use with caution";
  return "optional support";
}
