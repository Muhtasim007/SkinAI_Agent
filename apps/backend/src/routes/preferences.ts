import { Hono } from "hono";
import { z } from "zod";
import {
  deleteUserPreference,
  getUserPreference,
  upsertUserPreference,
} from "../services/preference-service";
import { toErrorResponse } from "../services/errors";
import { createAuditLog } from "../services/audit-log-service";

export const preferenceRoutes = new Hono();

const schema = z.object({
  skinSensitivity: z.enum(["low", "medium", "high", "unknown"]).optional(),
  preferredTexture: z.enum(["gel", "cream", "lotion", "serum", "lightweight", "rich", "any", "no_preference"]).optional(),
  avoidedIngredients: z.array(z.string()).max(30).optional(),
  avoidIngredients: z.array(z.string()).max(30).optional(),
  preferredIngredients: z.array(z.string()).max(30).optional(),
  budgetMin: z.number().min(0).optional(),
  budgetMax: z.number().min(0).optional(),
  fragrancePreference: z.enum(["fragrance_free", "light_fragrance", "light_fragrance_ok", "any", "no_preference"]).optional(),
  routineComplexity: z.enum(["minimal", "standard", "advanced"]).optional(),
  sunscreenPreference: z.enum(["mineral", "chemical", "hybrid", "no_preference"]).optional(),
  knownIrritants: z.array(z.string()).max(30).optional(),
  preferredCategories: z.array(z.string()).max(30).optional(),
  blockedCategories: z.array(z.string()).max(30).optional(),
});

preferenceRoutes.get("/preferences", async (c) => {
  const { userId } = c.get("auth");
  const preferences = await getUserPreference(userId);
  return c.json({ ok: true, preferences: serializePreference(preferences) });
});

preferenceRoutes.patch("/preferences", async (c) => {
  try {
    const { userId } = c.get("auth");
    const body = schema.parse(await c.req.json().catch(() => ({})));
    const preferences = await upsertUserPreference(userId, body);
    await createAuditLog({ userId, eventType: "PREFERENCES_UPDATED", c });
    return c.json({ ok: true, preferences: serializePreference(preferences) });
  } catch (err) {
    const res = toErrorResponse(err);
    return c.json(res.body, res.status as any);
  }
});

preferenceRoutes.delete("/preferences", async (c) => {
  const { userId } = c.get("auth");
  await deleteUserPreference(userId);
  await createAuditLog({ userId, eventType: "PREFERENCES_UPDATED", c, metadata: { deleted: true } });
  return c.json({ ok: true, preferences: null });
});

function serializePreference(preferences: any) {
  if (!preferences) return null;
  return {
    skinSensitivity: preferences.skinSensitivity,
    preferredTexture: preferences.preferredTexture,
    avoidedIngredients: preferences.avoidedIngredients ?? [],
    avoidIngredients: preferences.avoidIngredients ?? preferences.avoidedIngredients ?? [],
    preferredIngredients: preferences.preferredIngredients ?? [],
    budgetMin: preferences.budgetMin,
    budgetMax: preferences.budgetMax,
    fragrancePreference: preferences.fragrancePreference,
    routineComplexity: preferences.routineComplexity,
    sunscreenPreference: preferences.sunscreenPreference,
    knownIrritants: preferences.knownIrritants ?? [],
    preferredCategories: preferences.preferredCategories ?? [],
    blockedCategories: preferences.blockedCategories ?? [],
    lastUpdatedAt: preferences.lastUpdatedAt,
  };
}
