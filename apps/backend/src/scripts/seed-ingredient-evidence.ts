/**
 * Seed curated ingredient evidence records.
 * Run: bun run src/scripts/seed-ingredient-evidence.ts
 *
 * Idempotent: uses upsert on (ingredientKey, evidenceType, sourceTitle).
 * Does NOT generate fake citations. All records are curated_internal.
 */

import mongoose from "mongoose";
import { IngredientEvidence } from "../models/ingredient-evidence";

const MONGO_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/skinagent";

const DISCLAIMER =
  "This is general skincare information and not medical advice. It does not diagnose, treat, or cure any skin condition.";

const SOURCE = "SkinAgent curated cosmetic ingredient note";
const SAFETY_SOURCE = "SkinAgent curated safety policy note";

type EvidenceSeed = {
  ingredientKey: string;
  displayName: string;
  evidenceType: "ingredient_note" | "guideline_note" | "safety_note" | "routine_note";
  concerns: string[];
  skinTypes: string[];
  triageCompatibility: Array<"LOW_RISK" | "MODERATE_RISK" | "HIGH_RISK" | "UNCERTAIN">;
  summary: string;
  safetyNote?: string;
  sourceTitle: string;
  sourceType: "curated_internal" | "guideline" | "pubmed" | "textbook" | "label";
  evidenceStrength: "general" | "moderate" | "limited";
  nonDiagnosticDisclaimer: string;
};

const records: EvidenceSeed[] = [
  // ─── GENTLE / BARRIER SUPPORT ───────────────────────────────────────────────
  {
    ingredientKey: "ceramide",
    displayName: "Ceramides",
    evidenceType: "ingredient_note",
    concerns: ["barrier_support", "dryness", "sensitive_skin"],
    skinTypes: ["all", "dry", "sensitive"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
    summary:
      "Ceramides are lipid molecules commonly used in moisturizers to support the skin barrier and help reduce dryness-related discomfort. They are considered a gentle skincare ingredient compatible with most routines.",
    safetyNote:
      "Generally well-tolerated. Suitable for sensitive and compromised skin barriers. Individual tolerance can vary.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "glycerin",
    displayName: "Glycerin (Glycerol)",
    evidenceType: "ingredient_note",
    concerns: ["hydration", "barrier_support", "dryness"],
    skinTypes: ["all", "dry", "normal", "oily", "combination", "sensitive"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
    summary:
      "Glycerin is a widely used humectant that helps attract water to the skin. It is a core ingredient in many moisturizers and is suitable for virtually all skin types and routines.",
    safetyNote:
      "One of the most broadly tolerated skincare ingredients. No significant safety concerns for topical cosmetic use.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "hyaluronic acid",
    displayName: "Hyaluronic Acid",
    evidenceType: "ingredient_note",
    concerns: ["hydration", "dryness", "barrier_support"],
    skinTypes: ["all", "dry", "oily", "combination", "sensitive"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
    summary:
      "Hyaluronic acid is a humectant that draws moisture to the skin surface. It is commonly found in hydrating serums and moisturizers. It is suitable for all skin types and routine stages.",
    safetyNote:
      "Generally well-tolerated with a low irritancy profile. Apply to damp skin for best humectant effect.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "panthenol",
    displayName: "Panthenol (Pro-Vitamin B5)",
    evidenceType: "ingredient_note",
    concerns: ["barrier_support", "hydration", "sensitive_skin", "dryness"],
    skinTypes: ["all", "sensitive", "dry"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
    summary:
      "Panthenol (pro-vitamin B5) is a soothing humectant used in moisturizers and serums to support skin comfort and hydration. It is considered gentle and compatible with most routines.",
    safetyNote: "Widely tolerated. Commonly used in post-procedure and sensitive-skin products.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "squalane",
    displayName: "Squalane",
    evidenceType: "ingredient_note",
    concerns: ["barrier_support", "dryness", "sensitive_skin"],
    skinTypes: ["all", "dry", "sensitive", "oily"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
    summary:
      "Squalane is a stable, plant-derived emollient that helps soften and smooth skin. It has a lightweight texture suitable for oily and dry skin types. It is considered non-comedogenic.",
    safetyNote:
      "Generally well-tolerated. Non-irritating. Suitable for acne-prone and sensitive skin.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "aloe vera",
    displayName: "Aloe Vera",
    evidenceType: "ingredient_note",
    concerns: ["soothing", "barrier_support", "sensitive_skin", "hydration"],
    skinTypes: ["all", "sensitive", "oily"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
    summary:
      "Aloe vera gel is widely used in skincare for its cooling, soothing, and hydrating properties. It is a common ingredient in lightweight moisturizers and gels.",
    safetyNote:
      "Generally well-tolerated. Rare contact allergy possible in individuals sensitive to plants in the Liliaceae family.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "centella asiatica",
    displayName: "Centella Asiatica (Cica)",
    evidenceType: "ingredient_note",
    concerns: ["barrier_support", "soothing", "sensitive_skin"],
    skinTypes: ["all", "sensitive", "dry"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
    summary:
      "Centella asiatica (cica) is a botanical extract used in cosmetics for its soothing properties and barrier-support role. It is popular in Korean skincare and barrier-repair formulations.",
    safetyNote: "Generally well-tolerated. Suitable for sensitive and compromised skin.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "niacinamide",
    displayName: "Niacinamide (Vitamin B3)",
    evidenceType: "ingredient_note",
    concerns: ["oil_control", "dark_spots", "barrier_support", "acne_support", "pore_appearance"],
    skinTypes: ["all", "oily", "combination", "sensitive"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
    summary:
      "Niacinamide is a form of vitamin B3 used in cosmetics for oil-control, pore-appearance, and skin-tone support. It is commonly included in serums and moisturizers for oily and combination skin.",
    safetyNote:
      "Generally well-tolerated at concentrations up to 10%. Higher concentrations may cause mild flushing in sensitive individuals.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  // ─── ZINC / MINERAL ─────────────────────────────────────────────────────────
  {
    ingredientKey: "zinc",
    displayName: "Zinc (Zinc PCA / Zinc Gluconate)",
    evidenceType: "ingredient_note",
    concerns: ["oil_control", "acne_support", "soothing"],
    skinTypes: ["oily", "combination", "normal"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK"],
    summary:
      "Zinc compounds (such as zinc PCA and zinc gluconate) are used in skincare for their oil-control and soothing properties. They are commonly found in toners and moisturizers for oily skin.",
    safetyNote:
      "Generally well-tolerated for topical use at cosmetic concentrations. Not a substitute for dermatologist-guided acne treatment.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  // ─── GREEN TEA / ANTIOXIDANT ─────────────────────────────────────────────────
  {
    ingredientKey: "green tea",
    displayName: "Green Tea Extract (EGCG)",
    evidenceType: "ingredient_note",
    concerns: ["antioxidant_support", "soothing", "oil_control"],
    skinTypes: ["all", "oily", "sensitive"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
    summary:
      "Green tea extract is used in cosmetics as an antioxidant and soothing ingredient. It is commonly found in toners and lightweight serums.",
    safetyNote: "Generally well-tolerated. Low irritancy profile at cosmetic concentrations.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  // ─── SUNSCREEN / PHOTOPROTECTION ─────────────────────────────────────────────
  {
    ingredientKey: "sunscreen",
    displayName: "Sunscreen (Broad-Spectrum SPF)",
    evidenceType: "routine_note",
    concerns: ["sun_protection", "acne_support", "dark_spots"],
    skinTypes: ["all"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
    summary:
      "Daily broad-spectrum sunscreen (SPF 30 or higher) is a widely recommended photoprotection step in skincare routines. It helps protect the skin from UV exposure regardless of skin type.",
    safetyNote:
      "Choose formulas suitable for your skin type. Mineral sunscreens (zinc oxide, titanium dioxide) are typically suitable for sensitive and acne-prone skin.",
    sourceTitle: "SkinAgent curated routine guidance note",
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "zinc oxide",
    displayName: "Zinc Oxide (Mineral Sunscreen)",
    evidenceType: "ingredient_note",
    concerns: ["sun_protection", "sensitive_skin", "soothing"],
    skinTypes: ["all", "sensitive", "oily"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
    summary:
      "Zinc oxide is a mineral UV filter used in sunscreens. It provides broad-spectrum UVA/UVB protection and is considered suitable for sensitive and acne-prone skin.",
    safetyNote:
      "Mineral sunscreens with zinc oxide are generally considered gentle options. May leave a slight white cast depending on formulation.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "titanium dioxide",
    displayName: "Titanium Dioxide (Mineral Sunscreen)",
    evidenceType: "ingredient_note",
    concerns: ["sun_protection", "sensitive_skin"],
    skinTypes: ["all", "sensitive"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
    summary:
      "Titanium dioxide is a mineral UV filter used in sunscreens, commonly combined with zinc oxide for broad-spectrum protection. It is considered suitable for sensitive skin.",
    safetyNote:
      "Generally well-tolerated for topical sunscreen use. Provides primarily UVB protection; often paired with zinc oxide for fuller coverage.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  // ─── VITAMIN C / BRIGHTENING ─────────────────────────────────────────────────
  {
    ingredientKey: "vitamin c",
    displayName: "Vitamin C (L-Ascorbic Acid)",
    evidenceType: "ingredient_note",
    concerns: ["antioxidant_support", "dark_spots", "brightening"],
    skinTypes: ["all", "normal", "combination", "oily"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK"],
    summary:
      "Vitamin C (ascorbic acid) is an antioxidant used in cosmetics for its brightening and antioxidant properties. It is commonly found in serums for sun-protection support and skin tone.",
    safetyNote:
      "Higher concentrations can cause mild irritation, especially in sensitive skin. Start with lower concentrations and introduce gradually. Not recommended as a primary choice for HIGH_RISK or UNCERTAIN routines without guidance.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "vitamin c",
    displayName: "Vitamin C — Safety Consideration for Sensitive/High-Risk",
    evidenceType: "safety_note",
    concerns: ["antioxidant_support"],
    skinTypes: ["sensitive"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK"],
    summary:
      "Vitamin C serums at standard concentrations (10–20%) may cause stinging or irritation in sensitive or compromised skin. Conservative routines for HIGH_RISK and UNCERTAIN profiles typically prioritize barrier support before introducing actives.",
    safetyNote:
      "For HIGH_RISK or UNCERTAIN profiles, barrier-support products (ceramide, glycerin, panthenol) should be prioritized first. Consult a dermatologist before introducing active ingredients.",
    sourceTitle: SAFETY_SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  // ─── EXFOLIANTS — CAUTION ─────────────────────────────────────────────────────
  {
    ingredientKey: "salicylic acid",
    displayName: "Salicylic Acid (BHA)",
    evidenceType: "ingredient_note",
    concerns: ["acne_support", "oil_control", "exfoliation"],
    skinTypes: ["oily", "combination"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK"],
    summary:
      "Salicylic acid is a beta-hydroxy acid (BHA) used in cosmetics for oil-dissolving and pore-clearing properties. It is commonly found in cleansers and toners for oily, acne-prone skin.",
    safetyNote:
      "Can cause dryness, peeling, or irritation. Avoid concurrent use with other exfoliants. Not recommended for HIGH_RISK or UNCERTAIN routine profiles; introduce gradually under guidance.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "salicylic acid",
    displayName: "Salicylic Acid — Safety Policy for HIGH_RISK/UNCERTAIN",
    evidenceType: "safety_note",
    concerns: ["acne_support"],
    skinTypes: ["all"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK"],
    summary:
      "Salicylic acid is an active exfoliant that is not suitable for conservative HIGH_RISK or UNCERTAIN routine profiles in this prototype. Gentle barrier-support products are prioritized for these profiles.",
    safetyNote:
      "Not recommended for HIGH_RISK or UNCERTAIN flows unless clinician-guided. Conservative routines focus on gentle hydration and barrier support.",
    sourceTitle: SAFETY_SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "glycolic acid",
    displayName: "Glycolic Acid (AHA)",
    evidenceType: "ingredient_note",
    concerns: ["exfoliation", "texture", "dark_spots"],
    skinTypes: ["normal", "oily", "combination"],
    triageCompatibility: ["LOW_RISK"],
    summary:
      "Glycolic acid is an alpha-hydroxy acid (AHA) used for surface exfoliation. It is commonly found in chemical exfoliants and toners. It can support skin texture and surface cell turnover.",
    safetyNote:
      "Can increase sun sensitivity. Use with daily SPF. Not recommended for sensitive, HIGH_RISK, or UNCERTAIN skin profiles. Introduce slowly.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "glycolic acid",
    displayName: "Glycolic Acid — Safety Policy for HIGH_RISK/UNCERTAIN",
    evidenceType: "safety_note",
    concerns: ["exfoliation"],
    skinTypes: ["all"],
    triageCompatibility: ["LOW_RISK"],
    summary:
      "Glycolic acid is not compatible with conservative HIGH_RISK or UNCERTAIN safety profiles in this prototype. Active chemical exfoliants can worsen skin irritation in vulnerable conditions.",
    safetyNote:
      "Avoid in HIGH_RISK or UNCERTAIN flows. Conservative routines prioritize gentle barrier support and non-active ingredients.",
    sourceTitle: SAFETY_SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "lactic acid",
    displayName: "Lactic Acid (Mild AHA)",
    evidenceType: "ingredient_note",
    concerns: ["exfoliation", "hydration", "texture"],
    skinTypes: ["normal", "dry", "combination"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK"],
    summary:
      "Lactic acid is a mild alpha-hydroxy acid used for gentle exfoliation and hydration support. It is gentler than glycolic acid and suitable for dry or combination skin at lower concentrations.",
    safetyNote:
      "Gentler than other AHAs but still increases sun sensitivity. Use SPF. Not recommended for HIGH_RISK or UNCERTAIN profiles.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "azelaic acid",
    displayName: "Azelaic Acid",
    evidenceType: "ingredient_note",
    concerns: ["dark_spots", "acne_support", "soothing"],
    skinTypes: ["all", "sensitive", "oily", "combination"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK"],
    summary:
      "Azelaic acid is used in cosmetics for its oil-control and skin-tone support properties. It is considered relatively well-tolerated compared to other active ingredients and is used at cosmetic concentrations in OTC products.",
    safetyNote:
      "At prescription concentrations it is a medical treatment. OTC cosmetic concentrations are generally milder. Not recommended as primary choice for HIGH_RISK or UNCERTAIN without guidance.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  // ─── RETINOL — CAUTION ───────────────────────────────────────────────────────
  {
    ingredientKey: "retinol",
    displayName: "Retinol (Vitamin A Derivative)",
    evidenceType: "ingredient_note",
    concerns: ["texture", "wrinkles", "dark_spots"],
    skinTypes: ["normal", "combination"],
    triageCompatibility: ["LOW_RISK"],
    summary:
      "Retinol is a vitamin A derivative commonly used in cosmetics for skin-texture support. It is a commonly discussed ingredient in anti-aging routines. Introduction should be gradual.",
    safetyNote:
      "Can cause dryness, peeling, and photosensitivity. Not suitable for sensitive skin without acclimatization. Avoid during pregnancy. Not recommended for HIGH_RISK or UNCERTAIN routine profiles in this prototype.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "retinol",
    displayName: "Retinol — Safety Policy for HIGH_RISK/UNCERTAIN",
    evidenceType: "safety_note",
    concerns: ["texture", "wrinkles"],
    skinTypes: ["all"],
    triageCompatibility: ["LOW_RISK"],
    summary:
      "Retinol is not suitable for conservative HIGH_RISK or UNCERTAIN visual profiles in this prototype's safety policy. Active retinoids can cause significant irritation in vulnerable or inflammatory conditions.",
    safetyNote:
      "Avoid in HIGH_RISK or UNCERTAIN flows unless guided by a licensed clinician. Conservative routines focus on gentle barrier support.",
    sourceTitle: SAFETY_SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  // ─── BENZOYL PEROXIDE — CAUTION ───────────────────────────────────────────────
  {
    ingredientKey: "benzoyl peroxide",
    displayName: "Benzoyl Peroxide",
    evidenceType: "ingredient_note",
    concerns: ["acne_support"],
    skinTypes: ["oily", "combination"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK"],
    summary:
      "Benzoyl peroxide is an OTC cosmetic active used in acne-supportive cleansers and spot treatments. It is considered effective for acne-prone skin but can cause significant dryness and irritation.",
    safetyNote:
      "Can bleach fabrics. May cause significant dryness or peeling. Not recommended for sensitive skin or HIGH_RISK/UNCERTAIN profiles without clinician guidance.",
    sourceTitle: SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "benzoyl peroxide",
    displayName: "Benzoyl Peroxide — Safety Policy for HIGH_RISK/UNCERTAIN",
    evidenceType: "safety_note",
    concerns: ["acne_support"],
    skinTypes: ["all"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK"],
    summary:
      "Benzoyl peroxide is not compatible with conservative HIGH_RISK or UNCERTAIN safety profiles in this prototype. These profiles prioritize gentle barrier support over active acne-targeted ingredients.",
    safetyNote:
      "Avoid in HIGH_RISK or UNCERTAIN flows unless clinician-guided. Gentle cleansers and barrier moisturizers are preferred for these profiles.",
    sourceTitle: SAFETY_SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  // ─── ADDITIONAL USEFUL RECORDS ──────────────────────────────────────────────
  {
    ingredientKey: "niacinamide",
    displayName: "Niacinamide — Safety Note for HIGH_RISK/UNCERTAIN",
    evidenceType: "safety_note",
    concerns: ["oil_control", "barrier_support"],
    skinTypes: ["sensitive"],
    triageCompatibility: ["HIGH_RISK", "UNCERTAIN"],
    summary:
      "Niacinamide is one of the gentler active ingredients and is compatible with HIGH_RISK and UNCERTAIN profiles in this prototype when used at typical cosmetic concentrations (2–5%).",
    safetyNote:
      "Generally suitable for conservative routines. Higher concentrations (>10%) may cause mild flushing. Preferred for gentle oil-control in high-risk profiles.",
    sourceTitle: SAFETY_SOURCE,
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "hyaluronic acid",
    displayName: "Hyaluronic Acid — Routine Role Note",
    evidenceType: "routine_note",
    concerns: ["hydration"],
    skinTypes: ["all"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
    summary:
      "Hyaluronic acid is suitable as a hydrating step in all routine profiles, including conservative HIGH_RISK and UNCERTAIN routines. It pairs well with barrier moisturizers.",
    safetyNote:
      "Layer under moisturizer for best effect. Apply on slightly damp skin. No significant safety concerns at cosmetic concentrations.",
    sourceTitle: "SkinAgent curated routine guidance note",
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "ceramide",
    displayName: "Ceramides — Routine Role in HIGH_RISK/UNCERTAIN",
    evidenceType: "routine_note",
    concerns: ["barrier_support"],
    skinTypes: ["all"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
    summary:
      "Ceramide-containing moisturizers are a first-line recommendation for conservative and high-risk skincare routines in this prototype. They support the skin barrier without introducing active ingredients.",
    safetyNote:
      "Suitable as a primary moisturizer step for all triage profiles including HIGH_RISK and UNCERTAIN.",
    sourceTitle: "SkinAgent curated routine guidance note",
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "squalane",
    displayName: "Squalane — Routine Role Note",
    evidenceType: "routine_note",
    concerns: ["barrier_support", "dryness"],
    skinTypes: ["all"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
    summary:
      "Squalane can be used as a gentle facial oil or emollient layer in all routine profiles. It layers well over water-based hydrators and under SPF.",
    safetyNote: "Non-comedogenic. Suitable for all triage profiles including HIGH_RISK/UNCERTAIN.",
    sourceTitle: "SkinAgent curated routine guidance note",
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
  {
    ingredientKey: "zinc oxide",
    displayName: "Zinc Oxide — Recommended for High-Risk Routines",
    evidenceType: "routine_note",
    concerns: ["sun_protection"],
    skinTypes: ["all", "sensitive"],
    triageCompatibility: ["LOW_RISK", "MODERATE_RISK", "HIGH_RISK", "UNCERTAIN"],
    summary:
      "Zinc oxide mineral sunscreen is the preferred SPF option for conservative HIGH_RISK and UNCERTAIN routine profiles due to its gentle, physical-only UV-blocking mechanism and low irritancy.",
    safetyNote:
      "Preferred over chemical UV filters for sensitive and acne-prone skin. Compatible with all triage levels.",
    sourceTitle: "SkinAgent curated routine guidance note",
    sourceType: "curated_internal",
    evidenceStrength: "general",
    nonDiagnosticDisclaimer: DISCLAIMER,
  },
];

async function main() {
  console.log(`Connecting to MongoDB: ${MONGO_URI.replace(/\/\/[^@]+@/, "//<credentials>@")}`);
  await mongoose.connect(MONGO_URI);
  console.log("Connected.");

  let created = 0;
  let updated = 0;

  for (const record of records) {
    const filter = {
      ingredientKey: record.ingredientKey,
      evidenceType: record.evidenceType,
      sourceTitle: record.sourceTitle,
    };

    const result = await IngredientEvidence.updateOne(filter, { $set: record }, { upsert: true });

    if (result.upsertedCount > 0) {
      created++;
      console.log(`  [CREATED] ${record.displayName} (${record.evidenceType})`);
    } else if (result.modifiedCount > 0) {
      updated++;
      console.log(`  [UPDATED] ${record.displayName} (${record.evidenceType})`);
    } else {
      console.log(`  [SKIPPED] ${record.displayName} (no change)`);
    }
  }

  const total = await IngredientEvidence.countDocuments();
  console.log(
    `\nSeed complete. Created: ${created}, Updated: ${updated}. Total records in DB: ${total}`,
  );

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
