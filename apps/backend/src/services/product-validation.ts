import { Types } from "mongoose";
import { Product } from "../models/product";
import { Category } from "../models/category";
import { DiscountType } from "../enums/discount";
import type { SafetyTriageLevel } from "../types/journal";

export type ProductEvidence = {
  productId: string;
  productSlug?: string;
  productName: string;
  price: number;
  reasonSelected: string;
  relevantSkinAnalysisSignal: string;
  relevantUserConstraint: string;
  reviewEvidence?: string;
  safetyCaution: string;
  databaseValidationStatus: "valid" | "removed_invalid_selection";
  category?: string;
  safetyProfile?: string;
  skinTypeMatch?: string;
  conditionConcernMatch?: string;
  coreRoutineRole?: string;
};

export type CandidateProduct = {
  _id: Types.ObjectId;
  name: string;
  slug?: string;
  description?: string;
  sellingPrice?: number;
  stock?: number;
  status?: boolean;
  productCategory?: string;
  tags?: string[];
  skinTypes?: string[];
  concerns?: string[];
  avoidFor?: string[];
  avoidWhenTriage?: string[];
  ingredients?: string[];
  claims?: string[];
  safetyProfile?:
    | "gentle_support"
    | "basic_support"
    | "moderate_acne_support"
    | "active_caution"
    | "avoid_uncertain"
    | "avoid_high_risk"
    | "active"
    | "unknown";
  isActiveTreatment?: boolean;
  rating?: number;
  reviewCount?: number;
  isSyntheticDemo?: boolean;
};

export type SafetyRecommendationValidation = {
  safeProducts: CandidateProduct[];
  safetyRecommendationGuard: "passed" | "fallback_used" | "blocked";
  safetyRecommendationGuardReason?: string;
  excludedUnsafeProductIds: string[];
  excludedUnsafeProductSlugs: string[];
  safetyRulesTriggered: string[];
};

const UNSAFE_ACTIVE_PATTERNS = [
  /\bretinol\b/i,
  /\bretinoid\b/i,
  /\bexfoliant\b/i,
  /\bexfoliating\b/i,
  /\baha\b/i,
  /\bbha\b/i,
  /\bsalicylic\b/i,
  /\bglycolic\b/i,
  /\blactic\s+acid\b/i,
  /\bbenzoyl\s+peroxide\b/i,
  /\bpeel\b/i,
  /\bdark\s+spot\s+active\b/i,
  /\bstrong\s+active\b/i,
  /\banti-aging\s+active\b/i,
  /\bresurfacing\b/i,
  /\bscrub\b/i,
  /\bstrong\b/i,
];

const CONSERVATIVE_EXCLUSION_PATTERNS = [
  ...UNSAFE_ACTIVE_PATTERNS,
  /\bacne\b/i,
  /\bmask\b/i,
  /\bdark\s+spot\b/i,
  /\bspot\s+treatment\b/i,
  /\btreatment\b/i,
  /\bactive\b/i,
  /\bclarifying\s+acne\b/i,
  /\bpimple\b/i,
  /\bblemish\s+treatment\b/i,
];

const CONSERVATIVE_SUPPORT_PATTERNS = [
  /\bcleanser\b/i,
  /\bmoisturi[sz]er\b/i,
  /\bsunscreen\b/i,
  /\bbarrier\s+(repair|support|cream)\b/i,
];

const SAFE_SUPPORT_NAME_ORDER = [
  "Gentle Hydrating Cleanser",
  "Barrier Repair Moisturizer",
  "Broad-Spectrum Mineral Sunscreen",
  "Fragrance-Free Daily Moisturizer",
  "Basic Non-Comedogenic Sunscreen",
  "Gentle Cream Cleanser",
  "Ceramide Barrier Cream",
];

const SAFE_SUPPORT_CATALOG = [
  {
    name: "Gentle Hydrating Cleanser",
    productCategory: "cleanser",
    subcategoryName: "Cleansers",
    description: "A gentle basic cleanser for daily comfort and simple skincare routines.",
    ingredients: ["Glycerin", "Panthenol"],
    sellingPrice: 14,
  },
  {
    name: "Barrier Repair Moisturizer",
    productCategory: "moisturizer",
    subcategoryName: "Moisturizers",
    description: "A basic moisturizer for barrier support and everyday hydration.",
    ingredients: ["Ceramides", "Glycerin"],
    sellingPrice: 18,
  },
  {
    name: "Broad-Spectrum Mineral Sunscreen",
    productCategory: "sunscreen",
    subcategoryName: "Sunscreens",
    description: "A broad-spectrum mineral sunscreen for daily UV protection.",
    ingredients: ["Zinc Oxide"],
    sellingPrice: 20,
  },
  {
    name: "Fragrance-Free Daily Moisturizer",
    productCategory: "moisturizer",
    subcategoryName: "Moisturizers",
    description: "A fragrance-free daily moisturizer for general and sensitive-feeling skin.",
    ingredients: ["Glycerin", "Squalane"],
    sellingPrice: 16,
  },
  {
    name: "Basic Non-Comedogenic Sunscreen",
    productCategory: "sunscreen",
    subcategoryName: "Sunscreens",
    description: "A basic non-comedogenic sunscreen for daily protective skincare.",
    ingredients: ["Zinc Oxide", "Glycerin"],
    sellingPrice: 17,
  },
  {
    name: "Gentle Cream Cleanser",
    productCategory: "cleanser",
    subcategoryName: "Cleansers",
    description: "A gentle cream cleanser for simple cleansing and daily comfort.",
    ingredients: ["Glycerin", "Panthenol"],
    sellingPrice: 13,
  },
  {
    name: "Ceramide Barrier Cream",
    productCategory: "moisturizer",
    subcategoryName: "Moisturizers",
    description: "A ceramide barrier cream for basic moisturizer support.",
    ingredients: ["Ceramides", "Panthenol"],
    sellingPrice: 19,
  },
] as const;

export function validateSelectedProducts(input: {
  candidateProducts: CandidateProduct[];
  selectedProductIdsOrSlugs: string[];
}): {
  validProducts: CandidateProduct[];
  invalidSelections: string[];
  hallucinationGuard: "passed" | "fallback_used" | "not_applicable";
} {
  const candidates = input.candidateProducts;
  if (!candidates.length) {
    return {
      validProducts: [],
      invalidSelections: input.selectedProductIdsOrSlugs,
      hallucinationGuard: "not_applicable",
    };
  }

  const byId = new Map(candidates.map((p) => [String(p._id), p]));
  const bySlug = new Map(
    candidates
      .filter((p) => p.slug)
      .map((p) => [String(p.slug).toLowerCase(), p] as const),
  );

  const valid = new Map<string, CandidateProduct>();
  const invalidSelections: string[] = [];

  for (const raw of input.selectedProductIdsOrSlugs) {
    const selection = raw.trim();
    if (!selection) continue;
    const product =
      byId.get(selection) ?? bySlug.get(selection.toLowerCase()) ?? undefined;
    if (!product) {
      invalidSelections.push(selection);
      continue;
    }
    valid.set(String(product._id), product);
  }

  if (!valid.size) {
    for (const product of candidates.slice(0, 3)) valid.set(String(product._id), product);
    return {
      validProducts: [...valid.values()],
      invalidSelections: [
        ...invalidSelections,
        input.selectedProductIdsOrSlugs.length ? "no_valid_selection" : "empty_selection",
      ],
      hallucinationGuard: "fallback_used",
    };
  }

  return {
    validProducts: [...valid.values()],
    invalidSelections,
    hallucinationGuard: invalidSelections.length ? "fallback_used" : "passed",
  };
}

export async function findAvailableProduct(productIdOrSlug: string) {
  const key = productIdOrSlug.trim();
  const filter = Types.ObjectId.isValid(key)
    ? { _id: new Types.ObjectId(key) }
    : { slug: key };

  const product = await Product.findOne({ ...filter, status: true })
    .select({
      _id: 1,
      name: 1,
      slug: 1,
      sellingPrice: 1,
      stock: 1,
      status: 1,
      productCategory: 1,
      tags: 1,
      skinTypes: 1,
      concerns: 1,
      avoidFor: 1,
      avoidWhenTriage: 1,
      ingredients: 1,
      claims: 1,
      safetyProfile: 1,
      isActiveTreatment: 1,
      rating: 1,
      reviewCount: 1,
      isSyntheticDemo: 1,
      description: 1,
    })
    .lean();

  if (!product) return null;
  if (typeof product.stock === "number" && product.stock <= 0) return null;
  return product as CandidateProduct;
}

export async function getFallbackProducts(input?: {
  query?: string;
  maxPrice?: number;
  limit?: number;
}) {
  const filter: Record<string, unknown> = { status: true };
  if (input?.query?.trim()) {
    const q = input.query.trim();
    const terms = q.split(/\s+/).filter((term) => term.length >= 3).slice(0, 6);
    filter.$or = [
      { name: { $regex: escapeRegex(q), $options: "i" } },
      { description: { $regex: escapeRegex(q), $options: "i" } },
      { productCategory: { $regex: escapeRegex(q), $options: "i" } },
      { tags: { $in: terms.map((term) => new RegExp(escapeRegex(term), "i")) } },
      { concerns: { $in: terms.map((term) => new RegExp(escapeRegex(term.replace(/-/g, "_")), "i")) } },
    ];
  }
  if (typeof input?.maxPrice === "number") {
    filter.sellingPrice = { $lte: input.maxPrice };
  }

  const products = await Product.find(filter)
    .sort({ updatedAt: -1 })
    .limit(Math.max(1, Math.min(100, input?.limit ?? 5)))
    .select({
      _id: 1,
      name: 1,
      slug: 1,
      description: 1,
      sellingPrice: 1,
      stock: 1,
      status: 1,
      productCategory: 1,
      tags: 1,
      skinTypes: 1,
      concerns: 1,
      avoidFor: 1,
      avoidWhenTriage: 1,
      ingredients: 1,
      claims: 1,
      safetyProfile: 1,
      isActiveTreatment: 1,
      rating: 1,
      reviewCount: 1,
      isSyntheticDemo: 1,
    })
    .lean();

  return products as CandidateProduct[];
}

export async function getConservativeSupportProducts(input?: { limit?: number }) {
  let products = await findConservativeSupportProductDocs();
  let conservative = (products as CandidateProduct[])
    .filter(isConservativeSupportProduct)
    .sort((a, b) => safeSupportRank(a.name) - safeSupportRank(b.name));

  if (!conservative.length) {
    await ensureSafeSupportProducts();
    products = await findConservativeSupportProductDocs();
    conservative = (products as CandidateProduct[])
      .filter(isConservativeSupportProduct)
      .sort((a, b) => safeSupportRank(a.name) - safeSupportRank(b.name));
  }

  return conservative.slice(0, Math.max(1, Math.min(10, input?.limit ?? 5)));
}

export function preFilterCandidatesForSafety(input: {
  candidates: CandidateProduct[];
  triageLevel: SafetyTriageLevel;
  fallbackProducts?: CandidateProduct[];
}) {
  const excludedUnsafeProducts = input.candidates.filter((product) =>
    isUnsafeForTriage(product, input.triageLevel),
  );
  const safeProducts = input.candidates.filter(
    (product) => !isUnsafeForTriage(product, input.triageLevel),
  );
  const fallbackSafe = (input.fallbackProducts ?? []).filter(
    (product) => !isUnsafeForTriage(product, input.triageLevel),
  );
  return {
    safeProducts: uniqueCandidateProducts([...safeProducts, ...fallbackSafe]),
    excludedUnsafeProducts,
  };
}

export async function ensureSafeSupportProducts() {
  const root = await Category.findOneAndUpdate(
    { name: "Skincare" },
    {
      $setOnInsert: {
        name: "Skincare",
        description: "Skincare products",
        status: true,
      },
    },
    { upsert: true, new: true },
  );

  const subcategories = new Map<string, Types.ObjectId>();
  for (const name of ["Cleansers", "Moisturizers", "Sunscreens"]) {
    const subcategory = await Category.findOneAndUpdate(
      { name, parentCategory: root._id },
      {
        $setOnInsert: {
          parentCategory: root._id,
          name,
          description: `${name} for skincare routines`,
          status: true,
        },
      },
      { upsert: true, new: true },
    );
    subcategories.set(name, subcategory._id);
  }

  for (const item of SAFE_SUPPORT_CATALOG) {
    await Product.findOneAndUpdate(
      { slug: slugify(item.name) },
      {
        $set: {
          hasVariants: false,
          category: root._id,
          subcategory:
            subcategories.get(item.subcategoryName) ??
            subcategories.get("Moisturizers") ??
            root._id,
          name: item.name,
          slug: slugify(item.name),
          description: item.description,
          buyingPrice: Math.max(1, Math.floor(item.sellingPrice * 0.5)),
          sellingPrice: item.sellingPrice,
          discountType: DiscountType.PERCENTAGE,
          discountValue: 0,
          stock: 250,
          status: true,
          productCategory: item.productCategory,
          tags: ["gentle", "basic", "fragrance-free", "barrier-support", "uncertain-safe", "high-risk-safe"],
          skinTypes: ["all", "sensitive"],
          concerns: ["general", "sensitive_skin", "uncertain_safe", "high_risk_safe", "barrier_support"],
          avoidFor: [],
          ingredients: item.ingredients,
          safetyProfile: "gentle_support",
          claims: ["general support"],
          faqs: [
            {
              question: "When should I use it?",
              answer: "Use as part of a simple routine. Patch test before first use.",
            },
          ],
        },
      },
      { upsert: true, new: true },
    );
  }
}

async function findConservativeSupportProductDocs() {
  return Product.find({
    status: true,
    $or: [
      {
        safetyProfile: { $in: ["gentle_support", "basic_support"] },
        productCategory: {
          $in: ["cleanser", "moisturizer", "sunscreen", "barrier_cream", "lotion"],
        },
        isActiveTreatment: { $ne: true },
      },
      { name: { $in: SAFE_SUPPORT_NAME_ORDER } },
    ],
  })
    .sort({ updatedAt: -1 })
    .limit(100)
    .select({
      _id: 1,
      name: 1,
      slug: 1,
      description: 1,
      sellingPrice: 1,
      stock: 1,
      status: 1,
      productCategory: 1,
      tags: 1,
      skinTypes: 1,
      concerns: 1,
      avoidFor: 1,
      avoidWhenTriage: 1,
      ingredients: 1,
      claims: 1,
      safetyProfile: 1,
      isActiveTreatment: 1,
      rating: 1,
      reviewCount: 1,
      isSyntheticDemo: 1,
      category: 1,
      subcategory: 1,
    })
    .lean();
}

export async function validateProductsForSafety(input: {
  selectedProducts: CandidateProduct[];
  triageLevel: SafetyTriageLevel;
  fallbackProducts?: CandidateProduct[];
}): Promise<SafetyRecommendationValidation> {
  const selected = input.selectedProducts;
  const excluded = selected.filter((product) =>
    isUnsafeForTriage(product, input.triageLevel),
  );
  const selectedSafe = selected.filter(
    (product) => !isUnsafeForTriage(product, input.triageLevel),
  );

  if (input.triageLevel === "UNCERTAIN") {
    const conservative = selectedSafe.filter(isConservativeSupportProduct);
    if (conservative.length) {
      return {
        safeProducts: conservative,
        safetyRecommendationGuard:
          conservative.length === selected.length ? "passed" : "fallback_used",
        safetyRecommendationGuardReason:
          conservative.length === selected.length
            ? undefined
            : "Skin-condition result is unknown or uncertain; conservative cleanser/moisturizer/sunscreen policy applied.",
        excludedUnsafeProductIds: excluded.map((p) => String(p._id)),
        excludedUnsafeProductSlugs: excluded.map((p) => p.slug).filter(Boolean) as string[],
        safetyRulesTriggered:
          conservative.length === selected.length
            ? []
            : ["UNCERTAIN_CONSERVATIVE_RECOMMENDATION"],
      };
    }

    const fallback = (input.fallbackProducts ?? []).filter(
      isConservativeSupportProduct,
    );
    return {
      safeProducts: fallback,
      safetyRecommendationGuard: fallback.length ? "fallback_used" : "blocked",
      safetyRecommendationGuardReason:
        "Skin-condition result is unknown or uncertain; conservative cleanser/moisturizer/sunscreen policy applied.",
      excludedUnsafeProductIds: excluded.map((p) => String(p._id)),
      excludedUnsafeProductSlugs: excluded.map((p) => p.slug).filter(Boolean) as string[],
      safetyRulesTriggered: ["UNCERTAIN_CONSERVATIVE_RECOMMENDATION"],
    };
  }

  if (input.triageLevel === "HIGH_RISK") {
    const conservative = selectedSafe.filter(isConservativeSupportProduct);
    if (conservative.length) {
      return {
        safeProducts: conservative,
        safetyRecommendationGuard:
          conservative.length === selected.length ? "passed" : "fallback_used",
        safetyRecommendationGuardReason:
          conservative.length === selected.length
            ? undefined
            : "High-risk safety triage; consultation-first conservative product policy applied.",
        excludedUnsafeProductIds: excluded.map((p) => String(p._id)),
        excludedUnsafeProductSlugs: excluded.map((p) => p.slug).filter(Boolean) as string[],
        safetyRulesTriggered: ["HIGH_RISK_CONSULTATION_FIRST"],
      };
    }

    const fallback = (input.fallbackProducts ?? []).filter(
      isConservativeSupportProduct,
    );
    return {
      safeProducts: fallback,
      safetyRecommendationGuard: fallback.length ? "fallback_used" : "blocked",
      safetyRecommendationGuardReason:
        "High-risk safety triage; consultation-first conservative product policy applied.",
      excludedUnsafeProductIds: excluded.map((p) => String(p._id)),
      excludedUnsafeProductSlugs: excluded.map((p) => p.slug).filter(Boolean) as string[],
      safetyRulesTriggered: ["HIGH_RISK_CONSULTATION_FIRST"],
    };
  }

  if (input.triageLevel === "MODERATE_RISK") {
    const prioritized = [...selectedSafe].sort((a, b) => {
      const aSupport = isConservativeSupportProduct(a) ? 0 : 1;
      const bSupport = isConservativeSupportProduct(b) ? 0 : 1;
      return aSupport - bSupport;
    });
    const fallback = prioritized.length
      ? prioritized
      : (input.fallbackProducts ?? []).filter((p) => !hasUnsafeActiveSignal(p));
    return {
      safeProducts: fallback,
      safetyRecommendationGuard: excluded.length ? "fallback_used" : "passed",
      safetyRecommendationGuardReason: excluded.length
        ? "Moderate-risk triage; aggressive active products were removed unless safety metadata supports cautious use."
        : undefined,
      excludedUnsafeProductIds: excluded.map((p) => String(p._id)),
      excludedUnsafeProductSlugs: excluded.map((p) => p.slug).filter(Boolean) as string[],
      safetyRulesTriggered: excluded.length
        ? ["MODERATE_RISK_AGGRESSIVE_ACTIVE_REMOVED"]
        : [],
    };
  }

  return {
    safeProducts: selectedSafe,
    safetyRecommendationGuard: excluded.length ? "fallback_used" : "passed",
    safetyRecommendationGuardReason: excluded.length
      ? "Unsafe active products were removed by safety recommendation guard."
      : undefined,
    excludedUnsafeProductIds: excluded.map((p) => String(p._id)),
    excludedUnsafeProductSlugs: excluded.map((p) => p.slug).filter(Boolean) as string[],
    safetyRulesTriggered: excluded.length ? ["UNSAFE_ACTIVE_REMOVED"] : [],
  };
}

export function buildProductEvidence(input: {
  products: CandidateProduct[];
  skinSignal: string;
  userConstraint?: string;
  safetyCaution?: string;
  triageLevel?: SafetyTriageLevel;
}): ProductEvidence[] {
  return input.products.map((product) => ({
    productId: String(product._id),
    productSlug: product.slug,
    productName: product.name,
    price: Number(product.sellingPrice ?? 0),
    category: product.productCategory,
    safetyProfile: product.safetyProfile,
    skinTypeMatch: (product.skinTypes ?? []).join(", ") || "general",
    conditionConcernMatch: (product.concerns ?? []).join(", ") || "general support",
    coreRoutineRole: routineRole(product.productCategory),
    reasonSelected: "Selected from the product database as a relevant skincare option.",
    relevantSkinAnalysisSignal: input.skinSignal,
    relevantUserConstraint: input.userConstraint ?? "No explicit constraint provided.",
    reviewEvidence: "Review evidence can be loaded with the review_summary tool.",
    safetyCaution:
      input.safetyCaution ??
      defaultSafetyCaution(input.triageLevel, product) ??
      "Patch test first and stop use if irritation occurs.",
    databaseValidationStatus: "valid",
  }));
}

export function isConservativeSupportProduct(product: CandidateProduct) {
  const text = searchableProductText(product);
  return (
    (product.safetyProfile === "gentle_support" ||
      product.safetyProfile === "basic_support" ||
      product.productCategory === "cleanser" ||
      product.productCategory === "moisturizer" ||
      product.productCategory === "sunscreen" ||
      product.productCategory === "barrier_cream" ||
      product.productCategory === "lotion" ||
      CONSERVATIVE_SUPPORT_PATTERNS.some((pattern) => pattern.test(text))) &&
    !hasConservativeExclusionSignal(product)
  );
}

export function hasUnsafeActiveSignal(product: CandidateProduct) {
  const text = searchableProductText(product);
  return UNSAFE_ACTIVE_PATTERNS.some((pattern) => pattern.test(text));
}

export function hasConservativeExclusionSignal(product: CandidateProduct) {
  const text = searchableProductText(product);
  return CONSERVATIVE_EXCLUSION_PATTERNS.some((pattern) => pattern.test(text));
}

function isUnsafeForTriage(
  product: CandidateProduct,
  triageLevel: SafetyTriageLevel,
) {
  if (triageLevel === "UNCERTAIN" || triageLevel === "HIGH_RISK") {
    if (product.isActiveTreatment) return true;
    if (product.avoidWhenTriage?.includes(triageLevel)) return true;
    return !isConservativeSupportProduct(product);
  }
  if (triageLevel === "MODERATE_RISK") {
    if (product.avoidWhenTriage?.includes(triageLevel)) return true;
    return hasUnsafeActiveSignal(product);
  }
  return hasUnsafeActiveSignal(product);
}

function searchableProductText(product: CandidateProduct) {
  return [
    product.name,
    product.slug,
    product.description,
    product.productCategory,
    product.safetyProfile,
    ...Object.entries(product as Record<string, unknown>)
      .filter(([key]) =>
        ["tags", "category", "subcategory", "ingredients", "concerns", "claims", "avoidFor"].includes(key),
      )
      .flatMap(([, value]) => stringifySearchValue(value)),
  ]
    .filter(Boolean)
    .join(" ");
}

function stringifySearchValue(value: unknown): string[] {
  if (!value) return [];
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(stringifySearchValue);
  if (typeof value === "object") {
    return Object.values(value as Record<string, unknown>).flatMap(
      stringifySearchValue,
    );
  }
  return [String(value)];
}

function defaultSafetyCaution(
  triageLevel: SafetyTriageLevel | undefined,
  product: CandidateProduct,
) {
  if (triageLevel === "HIGH_RISK") {
    return "Consult a dermatologist or doctor before using targeted products; this is gentle support only.";
  }
  if (triageLevel === "UNCERTAIN") {
    const acneLabel = /\bacne\b/i.test(searchableProductText(product))
      ? " This is not an acne-treatment recommendation."
      : "";
    return `Conservative support only while the skin-condition result is uncertain.${acneLabel}`;
  }
  if (triageLevel === "MODERATE_RISK") {
    return "Use cautiously, avoid cure claims, and introduce only one new product at a time.";
  }
  return undefined;
}

function routineRole(category?: string) {
  if (category === "cleanser" || category === "face_wash") return "cleanser";
  if (category === "moisturizer" || category === "barrier_cream" || category === "lotion" || category === "balm") return "moisturizer";
  if (category === "sunscreen") return "sunscreen";
  return "optional";
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function safeSupportRank(name?: string) {
  const index = SAFE_SUPPORT_NAME_ORDER.findIndex(
    (safeName) => safeName.toLowerCase() === name?.toLowerCase(),
  );
  return index === -1 ? SAFE_SUPPORT_NAME_ORDER.length : index;
}

function uniqueCandidateProducts(products: CandidateProduct[]) {
  const map = new Map<string, CandidateProduct>();
  for (const product of products) map.set(String(product._id), product);
  return [...map.values()];
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
