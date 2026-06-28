/**
 * Evidence Routes
 *
 * Provides curated, non-diagnostic ingredient evidence for product cards.
 * Auth-protected (covered by the global requireAuth() middleware in api.ts).
 *
 * Routes:
 *   GET /api/evidence/product/:productId
 *   GET /api/evidence/product/slug/:slug
 *
 * Optional query params:
 *   ?safetyTriage=HIGH_RISK
 *   ?skinType=normal
 *   ?concerns=barrier_support,sensitive_skin
 *
 * Privacy: only product metadata + evidence records returned.
 * No raw images, no personal user data, no session tokens, no API keys.
 */

import { Hono } from "hono";
import { getEvidenceForProduct } from "../services/ingredient-evidence-service";

export const evidenceRoutes = new Hono();

// GET /api/evidence/product/:productId
evidenceRoutes.get("/evidence/product/:productId", async (c) => {
  const { productId } = c.req.param();
  const { userId } = c.get("auth");
  const safetyTriage = c.req.query("safetyTriage") ?? undefined;
  const skinType = c.req.query("skinType") ?? undefined;
  const concernsRaw = c.req.query("concerns") ?? "";
  const concerns = concernsRaw
    ? concernsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined;

  try {
    const result = await getEvidenceForProduct({
      productId,
      userId,
      safetyTriage,
      skinType,
      concerns,
    });

    if (!result) {
      return c.json({ ok: false, error: "Product not found" }, 404);
    }

    return c.json({ ok: true, evidence: result });
  } catch (err) {
    console.error("[evidence] getEvidenceForProduct by id failed:", err);
    return c.json(
      {
        ok: false,
        error: "Failed to load evidence",
      },
      500,
    );
  }
});

// GET /api/evidence/product/slug/:slug
evidenceRoutes.get("/evidence/product/slug/:slug", async (c) => {
  const { slug } = c.req.param();
  const { userId } = c.get("auth");
  const safetyTriage = c.req.query("safetyTriage") ?? undefined;
  const skinType = c.req.query("skinType") ?? undefined;
  const concernsRaw = c.req.query("concerns") ?? "";
  const concerns = concernsRaw
    ? concernsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined;

  try {
    const result = await getEvidenceForProduct({
      slug,
      userId,
      safetyTriage,
      skinType,
      concerns,
    });

    if (!result) {
      return c.json({ ok: false, error: "Product not found" }, 404);
    }

    return c.json({ ok: true, evidence: result });
  } catch (err) {
    console.error("[evidence] getEvidenceForProduct by slug failed:", err);
    return c.json(
      {
        ok: false,
        error: "Failed to load evidence",
      },
      500,
    );
  }
});
