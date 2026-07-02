import { loadGuidelineCorpus } from "../rag/guideline-corpus-loader";

export type IngredientNote = {
  ingredient: string;
  category:
    | "hydrating"
    | "barrier_support"
    | "soothing"
    | "exfoliating"
    | "retinoid_like"
    | "sunscreen"
    | "fragrance"
    | "unknown";
  summary: string;
  suitability: {
    acneProne?: "generally_suitable" | "use_with_caution" | "avoid_if_irritated" | "unknown";
    sensitiveSkin?: "generally_suitable" | "use_with_caution" | "avoid_if_irritated" | "unknown";
  };
  cautions: string[];
  evidenceLevel: "database_note" | "guideline_supported" | "not_configured";
  citations: string[];
};

const INGREDIENT_DATABASE: Record<string, Omit<IngredientNote, "evidenceLevel" | "citations">> = {
  niacinamide: {
    ingredient: "Niacinamide",
    category: "soothing",
    summary: "A versatile B3 vitamin that supports the skin barrier, reduces redness, and balances sebum production without drying.",
    suitability: {
      acneProne: "generally_suitable",
      sensitiveSkin: "generally_suitable",
    },
    cautions: ["Rarely causes irritation, but flush is possible when combined with high concentration vitamin C."],
  },
  "salicylic acid": {
    ingredient: "Salicylic Acid",
    category: "exfoliating",
    summary: "A beta hydroxy acid (BHA) that penetrates oil-clogged pores to dissolve cellular debris, ideal for non-diagnostic acne support.",
    suitability: {
      acneProne: "generally_suitable",
      sensitiveSkin: "use_with_caution",
    },
    cautions: ["Can cause dryness or peeling. Use with caution if skin barrier is irritated or broken."],
  },
  "benzoyl peroxide": {
    ingredient: "Benzoyl Peroxide",
    category: "exfoliating",
    summary: "An antibacterial cosmetic active that targets blemish-causing microbes. Reduces cellular blockage but can bleach fabrics.",
    suitability: {
      acneProne: "generally_suitable",
      sensitiveSkin: "avoid_if_irritated",
    },
    cautions: ["Highly drying. Bleaches colored towels and clothing. Avoid mixing with strong retinoids unless formulated together."],
  },
  retinol: {
    ingredient: "Retinol",
    category: "retinoid_like",
    summary: "A vitamin A derivative that promotes cellular renewal and collagen synthesis. Highly effective but requires slow introduction.",
    suitability: {
      acneProne: "use_with_caution",
      sensitiveSkin: "avoid_if_irritated",
    },
    cautions: [
      "Not safe for use during pregnancy or breastfeeding.",
      "Must be used only at night. Generous sunscreen application is required during the day.",
    ],
  },
  "hyaluronic acid": {
    ingredient: "Hyaluronic Acid",
    category: "hydrating",
    summary: "A humectant that draws water into the skin's surface layers, keeping it plump and hydrated.",
    suitability: {
      acneProne: "generally_suitable",
      sensitiveSkin: "generally_suitable",
    },
    cautions: ["Apply to damp skin. In dry environments, it may draw moisture out of deeper skin layers if not sealed with an occlusive."],
  },
  ceramides: {
    ingredient: "Ceramides",
    category: "barrier_support",
    summary: "Lipids that mimic the natural skin barrier to restore moisture retention and soothe sensitizing irritation.",
    suitability: {
      acneProne: "generally_suitable",
      sensitiveSkin: "generally_suitable",
    },
    cautions: ["Very safe. Choose non-comedogenic formulations to prevent clogging acne-prone skin."],
  },
  fragrance: {
    ingredient: "Fragrance",
    category: "fragrance",
    summary: "Aromatic compounds added for sensory appeal. Offers no skin benefits and is a primary trigger for skin irritation.",
    suitability: {
      acneProne: "use_with_caution",
      sensitiveSkin: "avoid_if_irritated",
    },
    cautions: ["A common allergen. Fragrance-free alternatives are recommended for irritated or sensitive skin conditions."],
  },
  "zinc oxide": {
    ingredient: "Zinc Oxide",
    category: "sunscreen",
    summary: "A physical sunscreen filter that sits on top of the skin to block UVA and UVB rays, while offering soothing properties.",
    suitability: {
      acneProne: "generally_suitable",
      sensitiveSkin: "generally_suitable",
    },
    cautions: ["May leave a white cast. Ensure thorough cleansing at night to prevent product buildup."],
  },
};

export function getIngredientNote(query: string): IngredientNote | null {
  const norm = query.toLowerCase().trim();
  const dbEntry = INGREDIENT_DATABASE[norm];
  if (!dbEntry) {
    return null;
  }

  // Check guideline corpus for matches
  const corpus = loadGuidelineCorpus();
  const citations: string[] = [];
  let evidenceLevel: IngredientNote["evidenceLevel"] = "database_note";

  if (corpus.length === 0) {
    evidenceLevel = "not_configured";
  } else {
    for (const chunk of corpus) {
      if (chunk.content.toLowerCase().includes(norm)) {
        citations.push(chunk.id);
        evidenceLevel = "guideline_supported";
      }
    }
  }

  return {
    ...dbEntry,
    evidenceLevel,
    citations,
  };
}

export function getAllCommonIngredients(): IngredientNote[] {
  const corpus = loadGuidelineCorpus();
  const isCorpusConfigured = corpus.length > 0;

  return Object.keys(INGREDIENT_DATABASE).map((key) => {
    const dbEntry = INGREDIENT_DATABASE[key];
    const citations: string[] = [];
    let evidenceLevel: IngredientNote["evidenceLevel"] = "database_note";

    if (!isCorpusConfigured) {
      evidenceLevel = "not_configured";
    } else {
      for (const chunk of corpus) {
        if (chunk.content.toLowerCase().includes(key)) {
          citations.push(chunk.id);
          evidenceLevel = "guideline_supported";
        }
      }
    }

    return {
      ...dbEntry,
      evidenceLevel,
      citations,
    };
  });
}
