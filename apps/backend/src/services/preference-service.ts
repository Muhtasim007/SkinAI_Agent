import { UserPreference } from "../models/user-preference";

export type PreferenceSnapshot = {
  skinSensitivity?: string;
  preferredTexture?: string;
  avoidedIngredients?: string[];
  avoidIngredients?: string[];
  preferredIngredients?: string[];
  budgetMin?: number;
  budgetMax?: number;
  fragrancePreference?: string;
  routineComplexity?: string;
  sunscreenPreference?: string;
  knownIrritants?: string[];
  preferredCategories?: string[];
  blockedCategories?: string[];
};

export async function getUserPreference(userId: string) {
  return UserPreference.findOne({ userId }).lean();
}

export async function upsertUserPreference(userId: string, input: PreferenceSnapshot) {
  const update = normalizePreferenceInput(input);
  return UserPreference.findOneAndUpdate(
    { userId },
    { $set: { ...update, userId, lastUpdatedAt: new Date() } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();
}

export async function deleteUserPreference(userId: string) {
  await UserPreference.deleteOne({ userId });
}

export function buildPreferenceSnapshot(value: unknown): PreferenceSnapshot | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const pref = value as Record<string, unknown>;
  return normalizePreferenceInput(pref);
}

export function preferenceExplanation(snapshot?: PreferenceSnapshot) {
  if (!snapshot) return [];
  const notes: string[] = [];
  if (snapshot.budgetMax) notes.push(`budget under $${snapshot.budgetMax}`);
  if (snapshot.budgetMin) notes.push(`budget from $${snapshot.budgetMin}`);
  if (snapshot.fragrancePreference === "fragrance_free") notes.push("fragrance-free preference");
  if (snapshot.preferredTexture && !["no_preference", "any"].includes(snapshot.preferredTexture)) {
    notes.push(`${snapshot.preferredTexture} texture`);
  }
  if (snapshot.routineComplexity) notes.push(`${snapshot.routineComplexity} routine complexity`);
  if (snapshot.sunscreenPreference && snapshot.sunscreenPreference !== "no_preference") {
    notes.push(`${snapshot.sunscreenPreference} sunscreen preference`);
  }
  const avoided = [...(snapshot.avoidedIngredients ?? []), ...(snapshot.avoidIngredients ?? [])];
  if (avoided.length) {
    notes.push(`avoided ingredients: ${avoided.join(", ")}`);
  }
  if (snapshot.knownIrritants?.length) {
    notes.push(`known irritants avoided when possible: ${snapshot.knownIrritants.join(", ")}`);
  }
  return notes;
}

function normalizePreferenceInput(input: Record<string, unknown>): PreferenceSnapshot {
  return {
    skinSensitivity: enumValue(input.skinSensitivity, ["low", "medium", "high", "unknown"]),
    preferredTexture: enumValue(input.preferredTexture, ["gel", "cream", "lotion", "serum", "lightweight", "rich", "any", "no_preference"]),
    avoidedIngredients: stringList(input.avoidedIngredients),
    avoidIngredients: stringList(input.avoidIngredients),
    preferredIngredients: stringList(input.preferredIngredients),
    budgetMin: numberValue(input.budgetMin),
    budgetMax: numberValue(input.budgetMax),
    fragrancePreference: enumValue(input.fragrancePreference, ["fragrance_free", "light_fragrance", "light_fragrance_ok", "any", "no_preference"]),
    routineComplexity: enumValue(input.routineComplexity, ["minimal", "standard", "advanced"]),
    sunscreenPreference: enumValue(input.sunscreenPreference, ["mineral", "chemical", "hybrid", "no_preference"]),
    knownIrritants: stringList(input.knownIrritants),
    preferredCategories: stringList(input.preferredCategories),
    blockedCategories: stringList(input.blockedCategories),
  };
}

function stringList(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => String(item).trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 30);
}

function numberValue(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return undefined;
  return Math.round(value * 100) / 100;
}

function enumValue<T extends string>(value: unknown, values: readonly T[]) {
  return values.includes(value as T) ? (value as T) : undefined;
}
