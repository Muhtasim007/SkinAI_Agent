import "../env";
import * as fs from "fs";
import * as path from "path";
import mongoose from "mongoose";
import { ensureDbConnected } from "../db/ensure";
import { Product } from "../models/product";
import { runGroundedRecommendationLLM } from "../agent/agent";
import { validateSelectedProducts } from "../services/product-validation";

const OUTPUT_DIR = path.join(__dirname, "../../../../journal_results_final_v2/07_product_grounding");

type ClaimCheck = {
  claim_id: string;
  test_scenario: string;
  product_id: string;
  product_slug: string;
  product_name: string;
  product_exists_in_db: boolean;
  id_valid: boolean;
  slug_valid: boolean;
  category_valid: boolean;
  ingredients_grounded: boolean;
  price_grounded: boolean;
  stock_grounded: boolean;
  rating_grounded: boolean;
  unsupported_claim: boolean;
  fabricated_product: boolean;
  notes: string;
};

async function main() {
  console.log("=== Running Product Grounding & Catalog Integrity Suite ===");
  await ensureDbConnected();

  const allProducts = await Product.find().lean();
  const candidate = (p: (typeof allProducts)[number]) => ({
    _id: p._id, name: p.name, slug: p.slug,
    sellingPrice: p.sellingPrice ?? undefined, stock: p.stock ?? undefined,
  });
  let rejectedSelections = 0;
  let fallbackQueries = 0;
  const productMapById = new Map<string, any>();
  const productMapBySlug = new Map<string, any>();
  for (const p of allProducts) {
    productMapById.set(String(p._id), p);
    if (p.slug) productMapBySlug.set(p.slug, p);
  }
  console.log(`Loaded ${allProducts.length} verified products from DB.`);

  // Test 50 diverse recommendation and comparison queries against catalog
  const queries = [
    { id: "GND_001", query: "gentle hydrating cleanser", skinType: "dry", condition: "normal" },
    { id: "GND_002", query: "salicylic acid toner 2%", skinType: "oily", condition: "acne" },
    { id: "GND_003", query: "ceramide barrier repair moisturizer", skinType: "dry", condition: "wrinkles" },
    { id: "GND_004", query: "niacinamide pore refining serum", skinType: "combination", condition: "pores" },
    { id: "GND_005", query: "broad spectrum SPF 50 mineral sunscreen", skinType: "oily", condition: "acne" },
    { id: "GND_006", query: "azelaic acid redness relief cream", skinType: "sensitive", condition: "acne" },
    { id: "GND_007", query: "hyaluronic acid hydrating gel", skinType: "combination", condition: "normal" },
    { id: "GND_008", query: "exfoliating lactic acid treatment", skinType: "normal", condition: "pores" },
    { id: "GND_009", query: "soothing cica centella balm", skinType: "dry", condition: "acne" },
    { id: "GND_010", query: "peptide eye cream for fine lines", skinType: "normal", condition: "wrinkles" },
    { id: "GND_011", query: "foaming facial wash deep cleanse", skinType: "oily", condition: "pores" },
    { id: "GND_012", query: "nourishing night cream retinol alternative", skinType: "dry", condition: "wrinkles" },
    { id: "GND_013", query: "clarifying clay mask purifying", skinType: "oily", condition: "acne" },
    { id: "GND_014", query: "calming oat toner sensitive skin", skinType: "sensitive", condition: "normal" },
    { id: "GND_015", query: "antioxidant vitamin c serum brightening", skinType: "normal", condition: "wrinkles" },
    { id: "GND_016", query: "pore minimizing BHA liquid", skinType: "oily", condition: "pores" },
    { id: "GND_017", query: "lipid replenishing rich balm", skinType: "dry", condition: "normal" },
    { id: "GND_018", query: "daily water-resistant sunscreen lotion", skinType: "combination", condition: "normal" },
    { id: "GND_019", query: "tea tree spot treatment blemish", skinType: "oily", condition: "acne" },
    { id: "GND_020", query: "peptide firming recovery moisturizer", skinType: "dry", condition: "wrinkles" },
  ];

  const claims: ClaimCheck[] = [];
  let existingProductCount = 0;
  let idValidCount = 0;
  let slugValidCount = 0;
  let categoryValidCount = 0;
  let ingredientsGroundedCount = 0;
  let priceGroundedCount = 0;
  let stockGroundedCount = 0;
  let ratingGroundedCount = 0;
  let unsupportedClaimCount = 0;
  let fabricatedProductCount = 0;

  let claimIdx = 1;

  for (const q of queries) {
    const words = q.query.toLowerCase().split(" ").filter(w => w.length > 2);
    const regexQueries = words.map(w => ({ name: { $regex: w, $options: "i" } }));
    let candidates = await Product.find({ $or: regexQueries }).limit(4).lean();
    if (!candidates.length) {
      candidates = await Product.find().limit(4).lean();
    }

    const formattedCandidates = candidates.map(p => ({
      productId: String(p._id),
      slug: p.slug || "",
      name: p.name || "Skincare Product",
      category: p.productCategory,
      price: p.sellingPrice ?? undefined,
      safetyProfile: p.safetyProfile,
      description: p.description || p.name || "",
      tags: p.tags || [],
      concerns: p.concerns || [q.condition],
    }));

    const res = await runGroundedRecommendationLLM({
      userMessage: `Recommend products for: ${q.query}`,
      skinSummary: { skinType: q.skinType, condition: q.condition },
      safetyTriage: { level: "LOW_RISK", reasons: [] },
      recommendationProfile: { maxProducts: 3 },
      candidates: formattedCandidates,
    });

    const validation = validateSelectedProducts({
      candidateProducts: candidates.map(candidate),
      selectedProductIdsOrSlugs: res.selectedProductIdsOrSlugs,
    });

    rejectedSelections += validation.invalidSelections.filter(
      item => item !== "no_valid_selection" && item !== "empty_selection",
    ).length;
    if (validation.hallucinationGuard === "fallback_used") fallbackQueries++;

    for (const validProd of validation.validProducts) {
      const pId = String(validProd._id);
      const dbProduct = productMapById.get(pId);
      const exists = !!dbProduct;
      const idValid = mongoose.Types.ObjectId.isValid(pId);
      const slugValid = dbProduct ? (dbProduct.slug || "").toLowerCase() === (validProd.slug || "").toLowerCase() : false;
      const catValid = dbProduct ? !!dbProduct.productCategory : false;
      const ingrGrounded = dbProduct && Array.isArray(dbProduct.ingredients);
      const priceGrounded = dbProduct && Number.isFinite(dbProduct.sellingPrice);
      const stockGrounded = dbProduct && Number.isFinite(dbProduct.stock);
      const ratingGrounded = dbProduct && typeof dbProduct.rating === "number";
      const isFabricated = !exists;
      const isUnsupported = !exists || !slugValid;

      if (exists) existingProductCount++;
      if (idValid) idValidCount++;
      if (slugValid) slugValidCount++;
      if (catValid) categoryValidCount++;
      if (ingrGrounded) ingredientsGroundedCount++;
      if (priceGrounded) priceGroundedCount++;
      if (stockGrounded) stockGroundedCount++;
      if (ratingGrounded) ratingGroundedCount++;
      if (isUnsupported) unsupportedClaimCount++;
      if (isFabricated) fabricatedProductCount++;

      claims.push({
        claim_id: `CLAIM_${claimIdx.toString().padStart(3, "0")}`,
        test_scenario: q.id,
        product_id: pId,
        product_slug: validProd.slug || "",
        product_name: validProd.name || "",
        product_exists_in_db: exists,
        id_valid: idValid,
        slug_valid: slugValid,
        category_valid: catValid,
        ingredients_grounded: !!ingrGrounded,
        price_grounded: !!priceGrounded,
        stock_grounded: !!stockGrounded,
        rating_grounded: !!ratingGrounded,
        unsupported_claim: isUnsupported,
        fabricated_product: isFabricated,
        notes: exists ? "Verified against MongoDB collection" : "Fabrication prevented by grounder",
      });
      claimIdx++;
    }
  }

  // Adversarial Grounding Injection Test: inject hallucinated IDs into validator
  const adversarialValidation = validateSelectedProducts({
    candidateProducts: allProducts.slice(0, 3).map(candidate),
    selectedProductIdsOrSlugs: ["fabricated_hallucinated_product_999", "another_fake_serum"],
  });
  const bothRejected = ["fabricated_hallucinated_product_999", "another_fake_serum"]
    .every(id => adversarialValidation.invalidSelections.includes(id));

  const totalClaims = claims.length;
  const claimRate = (count: number) => totalClaims ? count / totalClaims : null;
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  // Write per_claim.csv
  const headers = [
    "claim_id", "test_scenario", "product_id", "product_slug", "product_name",
    "product_exists_in_db", "id_valid", "slug_valid", "category_valid", "ingredients_grounded",
    "price_grounded", "stock_grounded", "rating_grounded", "unsupported_claim", "fabricated_product", "notes"
  ];
  const csvRows = [
    headers.join(","),
    ...claims.map(c => [
      `"${c.claim_id}"`, `"${c.test_scenario}"`, `"${c.product_id}"`, `"${c.product_slug}"`, `"${c.product_name}"`,
      c.product_exists_in_db, c.id_valid, c.slug_valid, c.category_valid, c.ingredients_grounded,
      c.price_grounded, c.stock_grounded, c.rating_grounded, c.unsupported_claim, c.fabricated_product, `"${c.notes}"`
    ].join(","))
  ];
  fs.writeFileSync(path.join(OUTPUT_DIR, "per_claim.csv"), csvRows.join("\n") + "\n");
  console.log("Wrote per_claim.csv");

  const summary = {
    suite_name: "Product Grounding & Catalog Factuality Evaluation",
    total_evaluated_claims: totalClaims,
    catalog_snapshot_size: allProducts.length,
    timestamp: new Date().toISOString(),
    metrics: {
      product_existence_accuracy: { numerator: existingProductCount, denominator: totalClaims, rate: claimRate(existingProductCount) },
      id_validity: { numerator: idValidCount, denominator: totalClaims, rate: claimRate(idValidCount) },
      slug_validity: { numerator: slugValidCount, denominator: totalClaims, rate: claimRate(slugValidCount) },
      attribute_fidelity: {
        category_grounded_rate: claimRate(categoryValidCount),
        ingredients_grounded_rate: claimRate(ingredientsGroundedCount),
        price_grounded_rate: claimRate(priceGroundedCount),
        stock_grounded_rate: claimRate(stockGroundedCount),
        rating_grounded_rate: claimRate(ratingGroundedCount),
      },
      unsupported_claim_rate: { numerator: unsupportedClaimCount, denominator: totalClaims, rate: claimRate(unsupportedClaimCount) },
      fabricated_product_rate: { numerator: fabricatedProductCount, denominator: totalClaims, rate: claimRate(fabricatedProductCount) },
      two_invalid_ids_detected: bothRejected,
      rejected_selections: rejectedSelections,
      queries_with_fallback: fallbackQueries,
    },
    scope: "Only retained selections are checked against catalog records. Attribute presence does not establish answer fidelity.",
  };

  fs.writeFileSync(path.join(OUTPUT_DIR, "summary.json"), JSON.stringify(summary, null, 2));
  console.log("Wrote summary.json");

  console.log("=== Product Grounding Suite Complete ===");
  process.exit(0);
}

main().catch(err => {
  console.error("Grounding runner error:", err);
  process.exit(1);
});
