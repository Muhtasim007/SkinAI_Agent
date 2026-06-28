export type SyntheticCatalogProduct = {
  name: string;
  slug: string;
  productCategory: string;
  price: number;
  description: string;
  ingredients: string[];
  tags: string[];
  skinTypes: string[];
  concerns: string[];
  safetyProfile: string;
  isActiveTreatment: boolean;
  avoidWhenTriage: Array<"UNCERTAIN" | "HIGH_RISK">;
  stock: number;
  rating: number;
  reviewCount: number;
  isSyntheticDemo: true;
};

const categories = [
  "cleanser",
  "moisturizer",
  "sunscreen",
  "toner",
  "serum",
  "essence",
  "mask",
  "exfoliant",
  "spot_support",
  "barrier_cream",
  "gel",
  "lotion",
  "balm",
  "face_wash",
  "hydrating_mist",
] as const;

const skinTypes = ["normal", "oily", "dry", "combination", "sensitive", "all"] as const;
const concerns = [
  "general",
  "acne_support",
  "oil_control",
  "dryness",
  "barrier_support",
  "pores",
  "wrinkles",
  "dark_spots",
  "redness",
  "texture",
  "sun_protection",
  "sensitive_skin",
  "uncertain_safe",
  "high_risk_safe",
  "hydration",
] as const;

const gentleIngredients = [
  "Glycerin",
  "Panthenol",
  "Ceramide Complex",
  "Squalane",
  "Centella",
  "Green Tea",
  "Zinc Oxide",
  "Colloidal Oat",
];

const cautionIngredients = [
  "Niacinamide",
  "Azelaic Support Blend",
  "Encapsulated Retinoid",
  "Salicylic Acid",
  "Glycolic Acid",
  "Lactic Acid",
  "Vitamin C Derivative",
];

const adjectives = [
  "Gentle",
  "Daily",
  "Calm",
  "Balanced",
  "Hydrating",
  "Barrier",
  "Soft",
  "Lightweight",
  "Comfort",
  "Mineral",
  "Simple",
  "Cloud",
  "Fresh",
  "Pure",
  "Everyday",
  "Velvet",
  "Dew",
  "Clear",
  "Quiet",
  "Nourish",
];

export function generateSyntheticSkincareCatalog(count = 1000, seed = 20260618) {
  const random = mulberry32(seed);
  const products: SyntheticCatalogProduct[] = [];

  for (let i = 0; i < count; i++) {
    const category = categoryForIndex(i, count);
    const skinType = skinTypes[Math.floor(random() * skinTypes.length)] ?? "all";
    const concern = chooseConcern(category, i);
    const safetyProfile = chooseSafetyProfile(category, concern, i);
    const active = ["active_caution", "avoid_uncertain", "avoid_high_risk"].includes(safetyProfile);
    const ingredients = chooseIngredients(category, safetyProfile, random);
    const adjective = adjectives[Math.floor(random() * adjectives.length)] ?? "Daily";
    const categoryLabel = labelCategory(category);
    const concernLabel = concern.replace(/_/g, " ");
    const skinTypeLabel = skinType === "all" ? "All Skin" : `${capitalize(skinType)} Skin`;
    const name = `${adjective} ${categoryLabel} ${String(i + 1).padStart(4, "0")} for ${skinTypeLabel}`;
    const slug = `demo-${slugify(name)}`;
    const price = Math.round((8 + random() * 48) * 100) / 100;
    const stock = 40 + Math.floor(random() * 460);
    const rating = Math.round((3.7 + random() * 1.2) * 10) / 10;
    const reviewCount = 6 + Math.floor(random() * 240);
    const avoidWhenTriage =
      safetyProfile === "avoid_uncertain"
        ? ["UNCERTAIN"]
        : safetyProfile === "avoid_high_risk"
          ? ["HIGH_RISK", "UNCERTAIN"]
          : active
            ? ["HIGH_RISK", "UNCERTAIN"]
            : [];

    products.push({
      name,
      slug,
      productCategory: category,
      price,
      description: [
        `${categoryLabel} for ${concernLabel} support and ${skinTypeLabel.toLowerCase()} routines.`,
        active
          ? "Use cautiously and introduce one product at a time."
          : "Designed for a simple supportive routine with a comfortable finish.",
        "Synthetic demo catalog item; patch testing is recommended.",
      ].join(" "),
      ingredients,
      tags: [
        category,
        concern,
        skinType,
        safetyProfile,
        active ? "use_with_caution" : "gentle_routine",
      ],
      skinTypes: Array.from(new Set([skinType, "all"])),
      concerns: Array.from(new Set([concern, ...extraConcerns(category, safetyProfile)])),
      safetyProfile,
      isActiveTreatment: active,
      avoidWhenTriage: avoidWhenTriage as Array<"UNCERTAIN" | "HIGH_RISK">,
      stock,
      rating,
      reviewCount,
      isSyntheticDemo: true,
    });
  }

  return products;
}

function categoryForIndex(index: number, count: number) {
  if (count >= 1000) {
    if (index < 120) return "cleanser";
    if (index < 240) return "moisturizer";
    if (index < 360) return "sunscreen";
    return categories[(index - 360) % categories.length];
  }
  return categories[index % categories.length];
}

export function syntheticReviewComments(productName: string, count: number) {
  const themes = [
    "Lightweight texture and comfortable for a simple routine.",
    "Felt gentle; I still patch tested before regular use.",
    "Hydrating without feeling heavy or greasy.",
    "Worked well as part of a cleanser, moisturizer, and sunscreen routine.",
    "Comfortable under sunscreen during the day.",
    "Good simple barrier-support option for my routine.",
    "No dramatic claims, just a steady daily-use feel.",
    "Easy to layer and did not feel sticky for me.",
  ];
  return Array.from({ length: count }, (_, index) => {
    const theme = themes[index % themes.length];
    return `${theme} Product tried: ${productName}.`;
  });
}

function chooseConcern(category: string, index: number) {
  if (category === "sunscreen") return "sun_protection";
  if (category === "barrier_cream" || category === "balm") return "barrier_support";
  if (category === "exfoliant") return "texture";
  if (category === "spot_support") return "dark_spots";
  if (category === "hydrating_mist" || category === "essence") return "hydration";
  if (category === "gel" || category === "toner") return index % 2 === 0 ? "oil_control" : "pores";
  return concerns[index % concerns.length] ?? "general";
}

function chooseSafetyProfile(category: string, concern: string, index: number) {
  if (["cleanser", "moisturizer", "sunscreen", "barrier_cream", "lotion", "face_wash", "balm"].includes(category)) {
    return index % 4 === 0 ? "basic_support" : "gentle_support";
  }
  if (concern === "acne_support" && ["toner", "serum", "gel", "spot_support"].includes(category)) {
    return "moderate_acne_support";
  }
  if (["mask", "exfoliant"].includes(category)) return "avoid_uncertain";
  if (["serum", "spot_support"].includes(category)) return "active_caution";
  return index % 5 === 0 ? "avoid_high_risk" : "basic_support";
}

function chooseIngredients(category: string, safetyProfile: string, random: () => number) {
  const base = [
    gentleIngredients[Math.floor(random() * gentleIngredients.length)] ?? "Glycerin",
    gentleIngredients[Math.floor(random() * gentleIngredients.length)] ?? "Panthenol",
  ];
  if (safetyProfile === "moderate_acne_support") return [...base, "Niacinamide"];
  if (["active_caution", "avoid_uncertain", "avoid_high_risk"].includes(safetyProfile)) {
    return [...base, cautionIngredients[Math.floor(random() * cautionIngredients.length)] ?? "Niacinamide"];
  }
  if (category === "sunscreen") return ["Zinc Oxide", "Glycerin"];
  return Array.from(new Set(base));
}

function extraConcerns(category: string, safetyProfile: string) {
  const extras = [];
  if (["cleanser", "moisturizer", "sunscreen", "barrier_cream", "lotion", "face_wash"].includes(category)) {
    extras.push("general", "uncertain_safe", "high_risk_safe");
  }
  if (safetyProfile === "gentle_support" || safetyProfile === "basic_support") {
    extras.push("sensitive_skin", "barrier_support");
  }
  return extras;
}

function labelCategory(category: string) {
  return category
    .split("_")
    .map(capitalize)
    .join(" ");
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function mulberry32(seed: number) {
  return function random() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
