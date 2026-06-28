import mongoose from "mongoose";
import { existsSync, readFileSync } from "node:fs";
import connectDB from "./db/mongo";
import { Category } from "./models/category";
import { Product } from "./models/product";
import { Review } from "./models/review";
import { ReviewStatus } from "./enums/review";
import { DiscountType } from "./enums/discount";
import {
  generateSyntheticSkincareCatalog,
  syntheticReviewComments,
} from "./services/catalog-generator";

type SeedOptions = {
  products: number;
  minReviewsPerProduct: number;
  maxReviewsPerProduct: number;
  clearExisting: boolean;
};

const DEFAULTS: SeedOptions = {
  products: 1000,
  minReviewsPerProduct: 1,
  maxReviewsPerProduct: 3,
  clearExisting: false,
};

async function main() {
  await loadDotEnvFromBackendIfPresent();

  const opts = parseArgs(process.argv.slice(2));

  console.log("[seed] options", opts);

  await connectDB();

  if (opts.clearExisting) {
    console.log("[seed] clearing existing Category/Product/Review docs…");
    await Promise.all([Review.deleteMany({}), Product.deleteMany({}), Category.deleteMany({})]);
  }

  console.log("[seed] creating skincare categories…");
  const { root, subcategories } = await seedSkincareCategories();

  console.log("[seed] ensuring conservative support products…");
  const safeProducts = await seedSafeSupportProducts({
    rootCategoryId: root._id,
    subcategories,
  });

  console.log("[seed] upserting deterministic synthetic skincare catalog…");
  const products = await seedProducts({
    rootCategoryId: root._id,
    subcategories,
    count: opts.products,
  });

  console.log("[seed] upserting synthetic reviews…");
  const totalReviews = await seedReviews({
    products: [...safeProducts, ...products],
    minPerProduct: opts.minReviewsPerProduct,
    maxPerProduct: opts.maxReviewsPerProduct,
  });

  const stats = await seedStats();
  console.log("Seed complete:");
  console.log(`Products upserted: ${safeProducts.length + products.length}`);
  console.log(`Total products: ${stats.totalProducts}`);
  console.log(`Safe high-risk products: ${stats.safeHighRiskProducts}`);
  console.log(`Uncertain-safe products: ${stats.uncertainSafeProducts}`);
  console.log(`Cleanser products: ${stats.cleanserProducts}`);
  console.log(`Moisturizer products: ${stats.moisturizerProducts}`);
  console.log(`Sunscreen products: ${stats.sunscreenProducts}`);
  console.log(`Reviews upserted: ${totalReviews}`);
}

main()
  .catch((err) => {
    console.error("[seed] failed", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });

function parseArgs(args: string[]): SeedOptions {
  const opts: SeedOptions = { ...DEFAULTS };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--products") opts.products = clampInt(Number(args[++i]), 1, 10_000, DEFAULTS.products);
    if (a === "--min-reviews") opts.minReviewsPerProduct = clampInt(Number(args[++i]), 0, 200, DEFAULTS.minReviewsPerProduct);
    if (a === "--max-reviews") opts.maxReviewsPerProduct = clampInt(Number(args[++i]), 0, 200, DEFAULTS.maxReviewsPerProduct);
    if (a === "--clear") opts.clearExisting = true;
  }
  if (opts.maxReviewsPerProduct < opts.minReviewsPerProduct) {
    [opts.minReviewsPerProduct, opts.maxReviewsPerProduct] = [opts.maxReviewsPerProduct, opts.minReviewsPerProduct];
  }
  return opts;
}

function clampInt(n: number, min: number, max: number, fallback: number) {
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

async function seedSkincareCategories() {
  const root = await Category.findOneAndUpdate(
    { name: "Skincare", parentCategory: { $exists: false } },
    { $setOnInsert: { name: "Skincare", description: "Skincare products and routines", status: true } },
    { upsert: true, new: true },
  );

  const subcategoryNames = [
    "Cleansers",
    "Moisturizers",
    "Serums",
    "Sunscreens",
    "Treatments",
    "Toners",
    "Exfoliators",
    "Masks",
    "Eye Creams",
    "Lip Care",
  ];

  const subcategories = await Promise.all(
    subcategoryNames.map((name) =>
      Category.findOneAndUpdate(
        { name, parentCategory: root._id },
        {
          $setOnInsert: {
            parentCategory: root._id,
            name,
            description: `Skincare subcategory: ${name}`,
            status: true,
          },
        },
        { upsert: true, new: true },
      ),
    ),
  );

  return { root, subcategories };
}

async function seedProducts(input: { rootCategoryId: any; subcategories: any[]; count: number }) {
  const faqQuestions = [
    "How do I use it?",
    "Is it suitable for sensitive skin?",
    "When will I see results?",
    "Can I use it with other actives?",
    "Is it fragrance-free?",
  ];
  const subcategoryByCategory = mapSubcategoryByGeneratedCategory(input.subcategories);
  const generated = generateSyntheticSkincareCatalog(input.count);
  const created: any[] = [];
  for (const [i, item] of generated.entries()) {
    const sellingPrice = item.price;
    const buyingPrice = Math.max(1, Math.floor(sellingPrice * 0.5));
    const discountType = i % 5 === 0 ? DiscountType.FIXED : DiscountType.PERCENTAGE;
    const discountValue = discountType === DiscountType.FIXED ? 2 : i % 4 === 0 ? 10 : 0;

    const faqs = 3;
    const faqList = Array.from({ length: faqs }).map((_, idx) => ({
      question: faqQuestions[idx] || `FAQ ${idx + 1}`,
      answer: buildFaqAnswer(item.productCategory, item.ingredients[0] ?? "supportive ingredients"),
    }));

    const doc = await Product.findOneAndUpdate(
      { slug: item.slug },
      {
        $set: {
          hasVariants: false,
          category: input.rootCategoryId,
          subcategory: subcategoryByCategory.get(item.productCategory) ?? input.subcategories[0]?._id,
          name: item.name,
          slug: item.slug,
          description: item.description,
          buyingPrice,
          sellingPrice,
          discountType,
          discountValue,
          stock: item.stock,
          productCategory: item.productCategory,
          tags: item.tags,
          skinTypes: item.skinTypes,
          concerns: item.concerns,
          avoidFor: item.avoidWhenTriage,
          avoidWhenTriage: item.avoidWhenTriage,
          ingredients: item.ingredients,
          safetyProfile: item.safetyProfile,
          isActiveTreatment: item.isActiveTreatment,
          rating: item.rating,
          reviewCount: item.reviewCount,
          isSyntheticDemo: true,
          claims: ["synthetic demo skincare support"],
          status: true,
          faqs: faqList,
        },
      },
      { upsert: true, new: true },
    );

    created.push(doc);
  }

  return created;
}

async function seedSafeSupportProducts(input: { rootCategoryId: any; subcategories: any[] }) {
  const byName = new Map(input.subcategories.map((c) => [String(c.name), c._id]));
  const safeCatalog = [
    {
      name: "Gentle Hydrating Cleanser",
      productCategory: "cleanser",
      subcategory: byName.get("Cleansers"),
      description: "A gentle basic cleanser for daily comfort and simple skincare routines.",
      ingredients: ["Glycerin", "Panthenol"],
      sellingPrice: 14,
    },
    {
      name: "Barrier Repair Moisturizer",
      productCategory: "moisturizer",
      subcategory: byName.get("Moisturizers"),
      description: "A basic moisturizer for barrier support and everyday hydration.",
      ingredients: ["Ceramides", "Glycerin"],
      sellingPrice: 18,
    },
    {
      name: "Broad-Spectrum Mineral Sunscreen",
      productCategory: "sunscreen",
      subcategory: byName.get("Sunscreens"),
      description: "A broad-spectrum mineral sunscreen for daily UV protection.",
      ingredients: ["Zinc Oxide"],
      sellingPrice: 20,
    },
    {
      name: "Fragrance-Free Daily Moisturizer",
      productCategory: "moisturizer",
      subcategory: byName.get("Moisturizers"),
      description: "A fragrance-free daily moisturizer for general and sensitive-feeling skin.",
      ingredients: ["Glycerin", "Squalane"],
      sellingPrice: 16,
    },
    {
      name: "Basic Non-Comedogenic Sunscreen",
      productCategory: "sunscreen",
      subcategory: byName.get("Sunscreens"),
      description: "A basic non-comedogenic sunscreen for daily protective skincare.",
      ingredients: ["Zinc Oxide", "Glycerin"],
      sellingPrice: 17,
    },
    {
      name: "Gentle Cream Cleanser",
      productCategory: "cleanser",
      subcategory: byName.get("Cleansers"),
      description: "A gentle cream cleanser for simple cleansing and daily comfort.",
      ingredients: ["Glycerin", "Panthenol"],
      sellingPrice: 13,
    },
    {
      name: "Ceramide Barrier Cream",
      productCategory: "moisturizer",
      subcategory: byName.get("Moisturizers"),
      description: "A ceramide barrier cream for basic moisturizer support.",
      ingredients: ["Ceramides", "Panthenol"],
      sellingPrice: 19,
    },
  ] as const;

  const docs = [];
  for (const item of safeCatalog) {
    const slug = slugify(item.name);
    const doc = await Product.findOneAndUpdate(
      { slug },
      {
        $set: {
          hasVariants: false,
          category: input.rootCategoryId,
          subcategory: item.subcategory ?? byName.get("Moisturizers") ?? input.subcategories[0]?._id,
          name: item.name,
          slug,
          description: item.description,
          buyingPrice: Math.max(1, Math.floor(item.sellingPrice * 0.5)),
          sellingPrice: item.sellingPrice,
          discountType: DiscountType.PERCENTAGE,
          discountValue: 0,
          stock: 250,
          status: true,
          productCategory: item.productCategory,
          tags: ["gentle", "basic", "fragrance-free", "barrier-support", "uncertain-safe", "high-risk-safe"],
          skinTypes: ["all", "sensitive"],
          concerns: ["general", "sensitive_skin", "uncertain_safe", "high_risk_safe", "barrier_support"],
          avoidFor: [],
          avoidWhenTriage: [],
          ingredients: item.ingredients,
          safetyProfile: "gentle_support",
          isActiveTreatment: false,
          rating: 4.7,
          reviewCount: 48,
          isSyntheticDemo: true,
          claims: ["general support"],
          faqs: [
            {
              question: "When should I use it?",
              answer: "Use as part of a simple routine. Patch test before first use.",
            },
            {
              question: "Is this suitable when analysis is uncertain?",
              answer: "This is a conservative support product without acne-treatment or exfoliating claims.",
            },
          ],
        },
      },
      { upsert: true, new: true },
    );
    docs.push(doc);
  }
  return docs;
}

async function seedReviews(input: { products: any[]; minPerProduct: number; maxPerProduct: number }) {
  let total = 0;
  const reviewProducts = input.products.slice(0, Math.max(300, Math.min(input.products.length, 1000)));
  for (const [index, p] of reviewProducts.entries()) {
    const count = input.minPerProduct + (index % Math.max(1, input.maxPerProduct - input.minPerProduct + 1));
    const comments = syntheticReviewComments(p.name, count);
    for (const [commentIndex, comment] of comments.entries()) {
      const rating = 4 + ((index + commentIndex) % 2);
      const exists = await Review.exists({ product: p._id, comment });
      if (exists) continue;
      await Review.create({
        product: p._id,
        rating,
        comment,
        status: ReviewStatus.APPROVED,
      });
      total += 1;
    }
  }
  return total;
}

function weightedRating(): number {
  const r = Math.random();
  if (r < 0.08) return 1;
  if (r < 0.18) return 2;
  if (r < 0.38) return 3;
  if (r < 0.72) return 4;
  return 5;
}

function buildDescription(input: { type: string; ingredient: string; concern: string }) {
  return [
    `${input.type} formulated with ${input.ingredient} to support ${input.concern.toLowerCase()}.`,
    "Designed for everyday use with a comfortable finish.",
    "Patch test before first use and introduce actives gradually.",
  ].join(" ");
}

function buildFaqAnswer(type: string, ingredient: string) {
  return `Apply the ${type.toLowerCase()} as directed. Start slowly if you're new to ${ingredient}, and use sunscreen during the day.`;
}

function inferProductCategory(type: string) {
  const t = type.toLowerCase();
  if (t.includes("cleanser")) return "cleanser";
  if (t.includes("moisturizer")) return "moisturizer";
  if (t.includes("sunscreen")) return "sunscreen";
  if (t.includes("serum")) return "serum";
  if (t.includes("toner")) return "toner";
  if (t.includes("treatment")) return "treatment";
  if (t.includes("mask")) return "mask";
  return "other";
}

function mapSubcategoryByGeneratedCategory(subcategories: any[]) {
  const byName = new Map(subcategories.map((c) => [String(c.name).toLowerCase(), c._id]));
  const map = new Map<string, any>();
  const pairs: Array<[string, string]> = [
    ["cleanser", "Cleansers"],
    ["face_wash", "Cleansers"],
    ["moisturizer", "Moisturizers"],
    ["barrier_cream", "Moisturizers"],
    ["lotion", "Moisturizers"],
    ["balm", "Moisturizers"],
    ["sunscreen", "Sunscreens"],
    ["serum", "Serums"],
    ["essence", "Serums"],
    ["toner", "Toners"],
    ["hydrating_mist", "Toners"],
    ["exfoliant", "Exfoliators"],
    ["mask", "Masks"],
    ["spot_support", "Treatments"],
    ["gel", "Treatments"],
  ];
  for (const [category, subcategoryName] of pairs) {
    map.set(category, byName.get(subcategoryName.toLowerCase()) ?? subcategories[0]?._id);
  }
  return map;
}

async function seedStats() {
  const [
    totalProducts,
    safeHighRiskProducts,
    uncertainSafeProducts,
    cleanserProducts,
    moisturizerProducts,
    sunscreenProducts,
  ] = await Promise.all([
    Product.countDocuments({ status: true }),
    Product.countDocuments({
      status: true,
      productCategory: { $in: ["cleanser", "moisturizer", "sunscreen", "barrier_cream", "lotion"] },
      safetyProfile: { $in: ["gentle_support", "basic_support"] },
      isActiveTreatment: { $ne: true },
      avoidWhenTriage: { $nin: ["HIGH_RISK"] },
    }),
    Product.countDocuments({
      status: true,
      productCategory: { $in: ["cleanser", "moisturizer", "sunscreen", "barrier_cream", "lotion"] },
      safetyProfile: { $in: ["gentle_support", "basic_support"] },
      isActiveTreatment: { $ne: true },
      avoidWhenTriage: { $nin: ["UNCERTAIN"] },
    }),
    Product.countDocuments({ productCategory: "cleanser" }),
    Product.countDocuments({ productCategory: "moisturizer" }),
    Product.countDocuments({ productCategory: "sunscreen" }),
  ]);
  return {
    totalProducts,
    safeHighRiskProducts,
    uncertainSafeProducts,
    cleanserProducts,
    moisturizerProducts,
    sunscreenProducts,
  };
}

function isGentleSupportType(type: string, ingredient: string, concern: string) {
  return (
    ["Cleanser", "Moisturizer", "Sunscreen"].includes(type) &&
    !/acne|dark spots|wrinkles/i.test(concern) &&
    !/retinol|salicylic|glycolic|azelaic|vitamin c/i.test(ingredient)
  );
}

function slugifyTag(s: string) {
  return slugify(s).replace(/-/g, "_");
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

function randInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randFloat(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
    .slice(0, 80);
}

function uniqueSlug(base: string) {
  // Good enough for seeding; uniqueness enforced by `-<i>` suffix in caller.
  return base;
}

async function loadDotEnvFromBackendIfPresent() {
  // Bun doesn't automatically load arbitrary .env files for scripts in all setups.
  // This keeps local seeding easy without adding a dependency.
  const path = new URL("../.env", import.meta.url);
  if (!existsSync(path)) return;

  const text = readFileSync(path, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}
