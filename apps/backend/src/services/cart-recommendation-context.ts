import { Types } from "mongoose";
import { Message } from "../models/message";
import { Product } from "../models/product";
import { latestRecommendationGrounding } from "./recommendation-grounding";

export type RecommendedProductSummary = {
  productId: string;
  slug?: string;
  name: string;
  price?: number;
  category?: string;
  productType?: string;
  safetyProfile?: string;
};

type RecommendationContext = {
  products: RecommendedProductSummary[];
  source: string;
};

const PRODUCT_CATEGORY_TERMS = [
  "cleanser",
  "moisturizer",
  "sunscreen",
  "serum",
  "toner",
  "essence",
  "mask",
  "exfoliant",
  "treatment",
  "balm",
  "lotion",
  "gel",
  "face wash",
  "hydrating mist",
  "spot support",
  "barrier cream",
];

export function toRecommendedProductSummary(raw: any): RecommendedProductSummary | null {
  if (!raw) return null;
  const product = raw.product && typeof raw.product === "object" ? raw.product : raw;
  const productId = firstString(
    raw.productId,
    raw.id,
    raw._id,
    product.productId,
    product.id,
    product._id,
  );
  const slug = firstString(raw.productSlug, raw.slug, product.productSlug, product.slug);
  const name = firstString(raw.productName, raw.name, product.productName, product.name);
  if (!productId && !slug && !name) return null;
  const resolvedProductId = productId || slug || name || "unknown-product";

  return {
    productId: resolvedProductId,
    slug,
    name: name || slug || productId || "Product",
    price: firstNumber(raw.price, raw.sellingPrice, product.price, product.sellingPrice),
    category: firstString(raw.category, raw.productCategory, product.category, product.productCategory),
    productType: firstString(raw.productType, raw.coreRoutineRole, product.productType, product.routineRole),
    safetyProfile: firstString(raw.safetyProfile, product.safetyProfile),
  };
}

export function dedupeRecommendedProducts(
  products: Array<RecommendedProductSummary | null | undefined>,
): RecommendedProductSummary[] {
  const result: RecommendedProductSummary[] = [];

  for (const product of products) {
    if (!product) continue;
    const existingIndex = result.findIndex((item) => sameRecommendedProduct(item, product));
    if (existingIndex >= 0) {
      result[existingIndex] = {
        ...result[existingIndex],
        ...product,
        productId: result[existingIndex].productId || product.productId,
        slug: result[existingIndex].slug || product.slug,
        name: result[existingIndex].name || product.name,
      };
    } else {
      result.push(product);
    }
  }

  return result;
}

export function extractDirectProductReference(message: string) {
  const objectId = message.match(/\b[0-9a-f]{24}\b/i)?.[0];
  if (objectId) return objectId;
  const slug = message.match(/\b[a-z0-9]+(?:-[a-z0-9]+){2,}\b/i)?.[0];
  return slug;
}

export function isGenericCartAddRequest(message: string) {
  if (extractDirectProductReference(message)) return false;
  const normalized = normalizeText(message);
  if (!/\b(add|put|place)\b/.test(normalized) || !/\b(cart|bag)\b/.test(normalized)) {
    return false;
  }
  if (/\b(all|these|them|recommended|recommendations|routine|products|items)\b/.test(normalized)) {
    return true;
  }
  const mentionedCategory = PRODUCT_CATEGORY_TERMS.some((term) =>
    normalized.includes(normalizeText(term)),
  );
  return !mentionedCategory;
}

export function matchSpecificRecommendedProducts(
  message: string,
  products: RecommendedProductSummary[],
) {
  const normalized = normalizeText(message);
  const messageTokens = new Set(normalized.split(" ").filter(Boolean));
  const mentionedCategories = PRODUCT_CATEGORY_TERMS.filter((term) =>
    normalized.includes(normalizeText(term)),
  );

  const exactMatches = products.filter((product) => {
    const fields = [product.name, product.slug]
      .filter(Boolean)
      .map((value) => normalizeText(String(value)));

    return fields.some((field) => field && normalized.includes(field));
  });
  if (exactMatches.length) return dedupeRecommendedProducts(exactMatches);

  const tokenMatches = products.filter((product) => {
    const productTokens = [
      ...new Set(
        normalizeText(`${product.name} ${product.slug ?? ""}`)
          .split(" ")
          .filter((token) => token.length >= 3 || /^\d+$/.test(token)),
      ),
    ];
    const overlap = productTokens.filter((token) => messageTokens.has(token));
    return overlap.length >= Math.min(2, productTokens.length);
  });
  if (tokenMatches.length) return dedupeRecommendedProducts(tokenMatches);

  const categoryMatches = products.filter((product) => {
    const fields = [product.category, product.productType, product.name, product.slug]
      .filter(Boolean)
      .map((value) => normalizeText(String(value)));

    return mentionedCategories.some((term) =>
      fields.some((field) => field.includes(normalizeText(term))),
    );
  });

  return dedupeRecommendedProducts(categoryMatches);
}

export async function resolveCartAddProductTargets(input: {
  userId: string;
  conversationId?: string | Types.ObjectId;
  message: string;
}): Promise<{
  products: RecommendedProductSummary[];
  mode: "specific" | "generic" | "none";
  source: string;
}> {
  const context = await loadLatestRecommendationContext({
    userId: input.userId,
    conversationId: input.conversationId,
  });
  const directReference = extractDirectProductReference(input.message);

  if (directReference) {
    const matchedFromContext = context.products.filter((product) =>
      product.productId === directReference || product.slug === directReference,
    );
    if (matchedFromContext.length) {
      return { products: dedupeRecommendedProducts(matchedFromContext), mode: "specific", source: context.source };
    }

    const directProduct = await findActiveProductsByReferences([directReference], []);
    return {
      products: directProduct,
      mode: directProduct.length ? "specific" : "none",
      source: directProduct.length ? "direct_reference" : "none",
    };
  }

  const specificMatches = matchSpecificRecommendedProducts(input.message, context.products);
  if (specificMatches.length && !isGenericCartAddRequest(input.message)) {
    return { products: specificMatches, mode: "specific", source: context.source };
  }

  if (context.products.length) {
    return { products: context.products, mode: "generic", source: context.source };
  }

  return { products: [], mode: "none", source: "none" };
}

async function loadLatestRecommendationContext(input: {
  userId: string;
  conversationId?: string | Types.ObjectId;
}): Promise<RecommendationContext> {
  const conversationId = toObjectId(input.conversationId);
  if (conversationId) {
    const messages = await Message.find({
      userId: input.userId,
      conversationId,
      role: "assistant",
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .select({ metadata: 1, attachments: 1 })
      .lean();

    for (const message of messages) {
      const products = collectRecommendedProductsFromMessage(message);
      if (products.length) {
        return { products, source: "latest_assistant_message" };
      }
    }
  }

  const scopedGrounding = await latestRecommendationGrounding(input.userId, conversationId);
  const scopedProducts = await productsFromGrounding(scopedGrounding);
  if (scopedProducts.length) {
    return { products: scopedProducts, source: "latest_recommendation_grounding" };
  }

  const userGrounding = await latestRecommendationGrounding(input.userId);
  const userProducts = await productsFromGrounding(userGrounding);
  if (userProducts.length) {
    return { products: userProducts, source: "latest_user_recommendation_grounding" };
  }

  return { products: [], source: "none" };
}

function collectRecommendedProductsFromMessage(message: any) {
  const metadata = message?.metadata ?? {};
  const attachmentProducts = Array.isArray(message?.attachments)
    ? message.attachments.flatMap((attachment: any) => {
        if (attachment?.type === "products" && Array.isArray(attachment.products)) {
          return attachment.products;
        }
        if (attachment?.type === "product" && attachment.product) {
          return [attachment.product];
        }
        return [];
      })
    : [];

  return dedupeRecommendedProducts([
    ...(Array.isArray(metadata.recommendedProducts) ? metadata.recommendedProducts : []),
    ...(Array.isArray(metadata.productEvidence) ? metadata.productEvidence : []),
    ...(Array.isArray(metadata.products) ? metadata.products : []),
    ...attachmentProducts,
  ].map(toRecommendedProductSummary));
}

async function productsFromGrounding(grounding: any) {
  if (!grounding) return [];
  const ids = (grounding.selectedProductIds ?? []).map(String).filter(Types.ObjectId.isValid);
  const slugs = (grounding.selectedProductSlugs ?? []).map(String).filter(Boolean);
  return findActiveProductsByReferences(ids, slugs);
}

async function findActiveProductsByReferences(ids: string[], slugs: string[]) {
  const filters: any[] = [];
  if (ids.length) filters.push({ _id: { $in: ids.map((id) => new Types.ObjectId(id)) } });
  if (slugs.length) filters.push({ slug: { $in: slugs } });
  if (!filters.length) return [];

  const products = await Product.find({ status: true, $or: filters })
    .select({
      _id: 1,
      slug: 1,
      name: 1,
      sellingPrice: 1,
      productCategory: 1,
      safetyProfile: 1,
    })
    .lean();
  const summaries = products.map(toRecommendedProductSummary);
  return dedupeRecommendedProducts(summaries);
}

function sameRecommendedProduct(a: RecommendedProductSummary, b: RecommendedProductSummary) {
  return Boolean(
    (a.productId && b.productId && a.productId === b.productId) ||
      (a.slug && b.slug && a.slug === b.slug) ||
      (a.name && b.name && normalizeText(a.name) === normalizeText(b.name)),
  );
}

function firstString(...values: unknown[]) {
  const value = values.find((item) => typeof item === "string" && item.trim().length > 0);
  return typeof value === "string" ? value.trim() : undefined;
}

function firstNumber(...values: unknown[]) {
  const value = values.find((item) => typeof item === "number" && Number.isFinite(item));
  return typeof value === "number" ? value : undefined;
}

function normalizeText(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();
}

function toObjectId(value?: string | Types.ObjectId) {
  if (!value) return undefined;
  if (value instanceof Types.ObjectId) return value;
  return Types.ObjectId.isValid(value) ? new Types.ObjectId(value) : undefined;
}
