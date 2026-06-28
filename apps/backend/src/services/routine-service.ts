export type RoutineProductInput = {
  productId: string;
  name?: string;
  category?: string;
  coreRoutineRole?: string;
};

export type StructuredRoutine = {
  morning: Array<{ productId: string; role: string; instruction: string; caution: string }>;
  evening: Array<{ productId: string; role: string; instruction: string; caution: string }>;
  useWithCaution: string[];
  avoidForNow: string[];
};

export function buildSupportiveRoutine(input: {
  products: RoutineProductInput[];
  safetyTriage?: string;
}): StructuredRoutine {
  const triage = input.safetyTriage ?? "UNKNOWN";
  const caution =
    triage === "HIGH_RISK"
      ? "Consult a dermatologist or doctor before adding targeted active skincare."
      : triage === "UNCERTAIN"
        ? "Keep the routine conservative until the visual result is clearer."
        : "Patch test first and introduce one new product at a time.";

  const sunscreen = findByRole(input.products, "sunscreen");
  const cleanser = findByRole(input.products, "cleanser");
  const moisturizer = findByRole(input.products, "moisturizer");
  const optional = input.products.filter((product) => {
    const role = roleForProduct(product);
    return role !== "cleanser" && role !== "moisturizer" && role !== "sunscreen";
  });

  return {
    morning: [
      cleanser ? routineItem(cleanser, "cleanser", "Use a gentle cleanse if needed in the morning.", caution) : undefined,
      moisturizer ? routineItem(moisturizer, "moisturizer", "Apply a light layer for barrier support.", caution) : undefined,
      sunscreen ? routineItem(sunscreen, "sunscreen", "Apply as the final morning step and reapply with sun exposure.", caution) : undefined,
    ].filter(Boolean) as StructuredRoutine["morning"],
    evening: [
      cleanser ? routineItem(cleanser, "cleanser", "Cleanse gently in the evening.", caution) : undefined,
      moisturizer ? routineItem(moisturizer, "moisturizer", "Apply moisturizer after cleansing.", caution) : undefined,
      triage === "LOW_RISK" || triage === "MODERATE_RISK"
        ? optional[0]
          ? routineItem(optional[0], "optional", "Use only if tolerated; introduce separately from other new products.", caution)
          : undefined
        : undefined,
    ].filter(Boolean) as StructuredRoutine["evening"],
    useWithCaution:
      triage === "MODERATE_RISK"
        ? ["Introduce optional support products one at a time.", "Stop use if irritation appears."]
        : ["Patch test any new product before regular use."],
    avoidForNow:
      triage === "HIGH_RISK" || triage === "UNCERTAIN"
        ? ["Retinol or retinoids", "Exfoliating acids", "Peels, scrubs, or masks", "Acne-specific active products"]
        : ["Aggressive claims or multiple new active products at once"],
  };
}

function findByRole(products: RoutineProductInput[], role: string) {
  return products.find((product) => roleForProduct(product) === role);
}

function roleForProduct(product: RoutineProductInput) {
  const text = `${product.coreRoutineRole ?? ""} ${product.category ?? ""} ${product.name ?? ""}`.toLowerCase();
  if (text.includes("cleanser") || text.includes("face_wash")) return "cleanser";
  if (text.includes("sunscreen")) return "sunscreen";
  if (text.includes("moisturizer") || text.includes("barrier") || text.includes("lotion") || text.includes("balm")) return "moisturizer";
  return "optional";
}

function routineItem(product: RoutineProductInput, role: string, instruction: string, caution: string) {
  return {
    productId: product.productId,
    role,
    instruction,
    caution,
  };
}
