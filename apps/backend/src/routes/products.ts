import { Hono } from "hono";
import { z } from "zod";
import { Types } from "mongoose";
import { Product } from "../models/product";
import { getEvidenceForProduct } from "../services/ingredient-evidence-service";

export const productRoutes = new Hono();

const compareSchema = z.object({
  productIds: z.array(z.string()).min(2).max(5),
  context: z
    .object({
      skinType: z.string().optional(),
      condition: z.string().optional(),
      safetyTriage: z.string().optional(),
      userPreferences: z.record(z.unknown()).optional(),
    })
    .optional(),
});

productRoutes.post("/products/compare", async (c) => {
  const body = compareSchema.parse(await c.req.json().catch(() => ({})));
  const filters = body.productIds.map((id) =>
    Types.ObjectId.isValid(id) ? { _id: new Types.ObjectId(id) } : { slug: id },
  );
  const products = await Product.find({ status: true, $or: filters }).limit(5).lean();
  const evidence = await Promise.all(
    products.map((product) =>
      getEvidenceForProduct({
        productId: String(product._id),
        safetyTriage: body.context?.safetyTriage,
        skinType: body.context?.skinType,
        concerns: body.context?.condition ? [body.context.condition] : undefined,
      }),
    ),
  );
  const evidenceById = new Map(evidence.filter(Boolean).map((entry) => [entry!.product.id, entry!]));
  const rows = products.map((product) => {
    const ev = evidenceById.get(String(product._id));
    const triageCompatibility = ev?.matchedEvidence.length
      ? ev.matchedEvidence.every((record) => record.triageCompatible)
      : !["HIGH_RISK", "UNCERTAIN"].includes(String(body.context?.safetyTriage ?? "")) || !product.isActiveTreatment;
    const price = Number(product.sellingPrice ?? 0);
    return {
      id: String(product._id),
      name: product.name,
      slug: product.slug,
      category: product.productCategory,
      price,
      rating: product.rating ?? 0,
      reviewCount: product.reviewCount ?? 0,
      ingredients: product.ingredients ?? [],
      safetyProfile: product.safetyProfile,
      skinTypes: product.skinTypes ?? [],
      concerns: product.concerns ?? [],
      evidenceCoverage: {
        evidenceCount: ev?.matchedEvidence.length ?? 0,
        matchedIngredients: ev?.matchedEvidence.map((record) => record.displayName) ?? [],
        missingEvidenceIngredients: ev?.missingEvidenceIngredients ?? [],
      },
      triageCompatibility,
      pros: buildPros(product, ev, body.context),
      cautions: buildCautions(product, ev, body.context),
    };
  });

  const bestForBudget = [...rows].sort((a, b) => a.price - b.price)[0]?.id;
  const bestEvidenceCoverage = [...rows].sort(
    (a, b) => b.evidenceCoverage.evidenceCount - a.evidenceCoverage.evidenceCount,
  )[0]?.id;
  const safest = rows.find((row) => row.triageCompatibility)?.id;
  const sensitive = rows.find((row) => row.safetyProfile === "gentle_support" || row.skinTypes.includes("sensitive"))?.id;

  return c.json({
    ok: true,
    products: rows,
    comparison: {
      bestForSensitiveSkin: sensitive,
      bestForBudget,
      bestEvidenceCoverage,
      safestForCurrentTriage: safest,
      summary:
        "Comparison is safety-aware and evidence-informed using product database metadata and curated ingredient evidence records.",
    },
  });
});

function buildPros(product: any, evidence: any, context?: { skinType?: string; condition?: string }) {
  const pros: string[] = [];
  if (product.safetyProfile === "gentle_support" || product.safetyProfile === "basic_support") pros.push("Simple supportive safety profile.");
  if (context?.skinType && product.skinTypes?.includes(context.skinType)) pros.push(`Matches ${context.skinType} skin metadata.`);
  if (context?.condition && product.concerns?.includes(context.condition)) pros.push(`Matches ${context.condition.replace(/_/g, " ")} support metadata.`);
  if ((evidence?.matchedEvidence?.length ?? 0) > 0) pros.push("Has curated ingredient evidence records.");
  return pros.length ? pros : ["Database product with structured safety metadata."];
}

function buildCautions(product: any, evidence: any, context?: { safetyTriage?: string }) {
  const cautions: string[] = [];
  if (product.isActiveTreatment || product.safetyProfile === "active_caution") cautions.push("Contains active/caution product signals.");
  if (["HIGH_RISK", "UNCERTAIN"].includes(String(context?.safetyTriage ?? "")) && (product.isActiveTreatment || product.avoidWhenTriage?.includes(context?.safetyTriage))) {
    cautions.push("Not preferred for this triage profile in the prototype safety policy.");
  }
  const incompatible = evidence?.matchedEvidence?.filter((record: any) => !record.triageCompatible) ?? [];
  if (incompatible.length) cautions.push("Some curated ingredient records are incompatible with the current triage.");
  if (evidence?.missingEvidenceIngredients?.length) cautions.push("Some ingredients do not yet have curated evidence records.");
  return cautions.length ? cautions : ["Patch test first and introduce gradually."];
}
