import { Types } from "mongoose";
import { Product } from "../../models/product";
import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { openAiKeyConfigured } from "../../env";

export type ProductComparison = {
  products: Array<{
    productId: string;
    name: string;
    category?: string;
    price?: number;
    skinTypeMatches?: string[];
    concernMatches?: string[];
    safetyProfile?: string;
    keyNotes: string[];
  }>;
  comparisonSummary: string;
  bestFor: Array<{
    label: string;
    productId: string;
    reason: string;
  }>;
  cautions: string[];
  source: "database";
};

export async function compareProducts(productIds: string[]): Promise<ProductComparison> {
  const validIds = (productIds || [])
    .filter((id) => id && Types.ObjectId.isValid(id))
    .map((id) => new Types.ObjectId(id));

  if (validIds.length < 2) {
    throw new Error("Compare requires at least two valid products.");
  }

  const dbProducts = await Product.find({
    _id: { $in: validIds },
    status: true,
  })
    .select({
      _id: 1,
      name: 1,
      productCategory: 1,
      sellingPrice: 1,
      skinTypes: 1,
      concerns: 1,
      safetyProfile: 1,
      description: 1,
      claims: 1,
      avoidFor: 1,
    })
    .lean();

  if (dbProducts.length < 2) {
    throw new Error("Could not find at least two active database products to compare.");
  }

  const productsList = dbProducts.map((p) => ({
    productId: String(p._id),
    name: p.name,
    category: p.productCategory || "other",
    price: p.sellingPrice ?? undefined,
    skinTypeMatches: p.skinTypes || [],
    concernMatches: p.concerns || [],
    safetyProfile: p.safetyProfile || "unknown",
    keyNotes: p.claims && p.claims.length ? p.claims : [p.description.slice(0, 100) + "..."],
  }));

  const productNames = dbProducts.map((p) => p.name);
  let comparisonSummary = "";
  const bestFor: Array<{ label: string; productId: string; reason: string }> = [];
  const cautions: string[] = [];

  // 1. Gather all cautions
  for (const p of dbProducts) {
    if (p.safetyProfile === "active_caution" || p.safetyProfile === "avoid_uncertain" || p.safetyProfile === "avoid_high_risk") {
      cautions.push(`${p.name} carries a safety warning level of ${p.safetyProfile}. Use with high caution.`);
    }
    if (p.avoidFor && p.avoidFor.length > 0) {
      cautions.push(`Avoid ${p.name} if you have: ${p.avoidFor.join(", ")}.`);
    }
  }
  if (cautions.length === 0) {
    cautions.push("These products appear suitable for general skincare support. Introduce new products one at a time.");
  }

  // 2. Use OpenAI for smart, grounded comparisons if available
  if (openAiKeyConfigured()) {
    try {
      const apiKey = process.env.OPENAI_API_KEY;
      const model = new ChatOpenAI({
        apiKey,
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        temperature: 0.0,
      });

      const response = await model.invoke([
        new SystemMessage(
          `You are a skincare comparison assistant for SkinAgent, a non-diagnostic e-commerce platform.
Formulate a safe comparison between the provided products.
RULES:
1. Ground your comparison ONLY on the provided database attributes (price, category, concerns, skin types, claims).
2. Never make medical or diagnostic claims. Do not state that one product cures or treats a clinical disease.
3. Keep the bestFor recommendations based strictly on skinTypes/concerns matches from the DB.
Return JSON format matching:
{
  "comparisonSummary": "A concise paragraph comparing the products.",
  "bestFor": [
    { "label": "Skin Type / Concern category", "productId": "id", "reason": "Why it fits based on catalog parameters." }
  ]
}`
        ),
        new HumanMessage(
          `Compare these products:
${JSON.stringify(productsList, null, 2)}`
        ),
      ]);

      const raw = typeof response.content === "string" ? response.content : JSON.stringify(response.content);
      const parsed = JSON.parse(raw.trim().replace(/```json|```/g, ""));
      
      comparisonSummary = parsed.comparisonSummary || "";
      if (Array.isArray(parsed.bestFor)) {
        for (const item of parsed.bestFor) {
          if (item.label && item.productId && item.reason) {
            bestFor.push({
              label: item.label,
              productId: String(item.productId),
              reason: item.reason,
            });
          }
        }
      }
    } catch (err) {
      console.error("[compareProducts] OpenAI compare failed", err);
    }
  }

  // 3. Rules-based comparison fallback
  if (!comparisonSummary) {
    comparisonSummary = `Comparing ${productNames.join(" and ")}: `;
    for (const p of dbProducts) {
      comparisonSummary += `${p.name} is a $${p.sellingPrice} ${p.productCategory || "product"} targeting ${p.concerns?.join(", ") || "general skin support"}. `;
    }

    // Populate bestFor deterministically
    for (const p of dbProducts) {
      bestFor.push({
        label: p.concerns?.[0] || p.productCategory || "Skincare",
        productId: String(p._id),
        reason: `Matches concerns of ${p.concerns?.join(", ") || "general skin support"} for skin types: ${p.skinTypes?.join(", ") || "any"}.`,
      });
    }
  }

  return {
    products: productsList,
    comparisonSummary,
    bestFor,
    cautions,
    source: "database",
  };
}
