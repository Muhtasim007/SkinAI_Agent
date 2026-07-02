import { Types } from "mongoose";
import { Product } from "../../models/product";
import { Message } from "../../models/message";
import { getCart } from "../cart-service";
import { INTERNAL_RECOVERY_DEBUG_TEXT } from "../../utils/internal-debug-messages";

export type CompareContextResolution =
  | {
      status: "resolved";
      productIds: string[];
      source:
        | "explicit_user_text"
        | "last_recommended_products"
        | "last_recommendation_by_category"
        | "cart_items"
        | "selected_product_context";
      note?: string;
    }
  | {
      status: "needs_clarification";
      message: string;
      options?: Array<{
        label: string;
        action: string;
        productIds?: string[];
      }>;
    }
  | {
      status: "not_found";
      message: string;
    };

export function getMatchScore(candidate: string, product: any): number {
  const candLower = candidate.toLowerCase().trim();
  const prodNameLower = product.name.toLowerCase().trim();
  const prodSlugLower = product.slug.toLowerCase().trim();

  if (candLower === prodNameLower || candLower === prodSlugLower) {
    return 1.0;
  }

  if (candLower.includes(prodNameLower) || prodNameLower.includes(candLower)) {
    return 0.9;
  }

  const candTokens = candLower.split(/\s+/).filter((t: string) => t.length > 2);
  if (candTokens.length === 0) return 0;

  let matchCount = 0;
  for (const token of candTokens) {
    if (prodNameLower.includes(token) || prodSlugLower.includes(token)) {
      matchCount++;
    }
  }

  if (matchCount === candTokens.length) {
    return 0.8 + (matchCount / 100);
  }

  const prodTokens = prodNameLower.split(/\s+/).filter((t: string) => t.length > 2);
  return matchCount / Math.max(candTokens.length, prodTokens.length);
}

export async function resolveCompareContext(input: {
  userText: string;
  userId: string;
  conversationId?: string;
}): Promise<CompareContextResolution> {
  const text = input.userText.toLowerCase().trim();

  // 1. Fetch all active products
  const allProducts = await Product.find({ status: true })
    .select({ _id: 1, name: 1, slug: 1, productCategory: 1 })
    .lean();

  // A. Try explicit exact/substring matching on full names/slugs first
  const explicitMatches = allProducts.filter((p) => {
    const nameLower = p.name.toLowerCase();
    const slugLower = p.slug.toLowerCase();
    const nameRegex = new RegExp(`\\b${escapeRegex(nameLower)}\\b`, "i");
    const slugRegex = new RegExp(`\\b${escapeRegex(slugLower)}\\b`, "i");
    return nameRegex.test(text) || slugRegex.test(text) || text.includes(slugLower);
  });

  if (explicitMatches.length === 2) {
    return {
      status: "resolved",
      productIds: explicitMatches.map((p) => String(p._id)),
      source: "explicit_user_text",
    };
  }

  // B. Try delimiter-based splitting
  let cleanText = input.userText
    .replace(/\bside by side compare products of\b/gi, "")
    .replace(/\bside by side compare products\b/gi, "")
    .replace(/\bside by side compare\b/gi, "")
    .replace(/\bcompare products of\b/gi, "")
    .replace(/\bcompare products\b/gi, "")
    .replace(/\bcompare\b/gi, "")
    .trim();

  let finalCandidates = cleanText.split(/\b(?:and|vs|versus|with)\b/i).map(s => s.trim()).filter(Boolean);
  if (finalCandidates.length === 1 && cleanText.includes(",")) {
    finalCandidates = cleanText.split(",").map(s => s.trim()).filter(Boolean);
  }

  let uniqueResolvedFromSplit: any[] = [];
  if (finalCandidates.length >= 2) {
    const resolvedProducts: any[] = [];
    for (const candidate of finalCandidates) {
      let bestProduct: any = null;
      let bestScore = 0;
      for (const product of allProducts) {
        const score = getMatchScore(candidate, product);
        if (score > bestScore) {
          bestScore = score;
          bestProduct = product;
        }
      }
      if (bestProduct && bestScore >= 0.5) {
        resolvedProducts.push(bestProduct);
      }
    }

    const seenIds = new Set();
    for (const p of resolvedProducts) {
      const idStr = String(p._id);
      if (!seenIds.has(idStr)) {
        seenIds.add(idStr);
        uniqueResolvedFromSplit.push(p);
      }
    }

    if (uniqueResolvedFromSplit.length === 2) {
      return {
        status: "resolved",
        productIds: uniqueResolvedFromSplit.map(p => String(p._id)),
        source: "explicit_user_text",
      };
    }
  }

  // If explicitMatches found > 2 products, or split found > 2 products, ask for clarification
  if (explicitMatches.length > 2) {
    return {
      status: "needs_clarification",
      message: "I found more than two products. Do you want me to compare all of them, or just two?",
    };
  }
  if (uniqueResolvedFromSplit.length > 2) {
    return {
      status: "needs_clarification",
      message: "I found more than two products. Do you want me to compare all of them, or just two?",
    };
  }

  // C. Load last recommended products from metadata & attachments & latest report
  let candidateIds: string[] = [];
  if (input.conversationId && Types.ObjectId.isValid(input.conversationId)) {
    const lastAssistantMessage = await Message.findOne({
      conversationId: new Types.ObjectId(input.conversationId),
      userId: input.userId,
      role: "assistant",
      content: { $ne: INTERNAL_RECOVERY_DEBUG_TEXT },
      "metadata.internal": { $ne: true },
      "metadata.debugOnly": { $ne: true },
      "metadata.visible": { $ne: false },
    })
      .sort({ createdAt: -1 })
      .lean();

    if (lastAssistantMessage) {
      const prodEvidence = lastAssistantMessage.metadata?.productEvidence || [];
      if (Array.isArray(prodEvidence)) {
        for (const item of prodEvidence) {
          const id = item.product?.id || item.product?._id || item.productId || item._id;
          if (id) candidateIds.push(String(id));
        }
      }
      const recGrounding = lastAssistantMessage.metadata?.recommendationGrounding || [];
      if (Array.isArray(recGrounding)) {
        for (const item of recGrounding) {
          const id = item.product?.id || item.product?._id || item.productId || item._id;
          if (id) candidateIds.push(String(id));
        }
      }
      const attachments = lastAssistantMessage.attachments || [];
      if (Array.isArray(attachments)) {
        for (const att of attachments) {
          if (att.productId) {
            candidateIds.push(String(att.productId));
          }
          if (att.productIds && Array.isArray(att.productIds)) {
            candidateIds.push(...att.productIds.map(String));
          }
        }
      }
    }
  }

  // Load from latest report
  try {
    const { SkinReport } = await import("../../models/skin-report");
    const latestReport = await SkinReport.findOne({ userId: input.userId })
      .sort({ createdAt: -1 })
      .lean();
    if (latestReport && Array.isArray(latestReport.selectedProductIds)) {
      candidateIds.push(...latestReport.selectedProductIds.map(String));
    }
  } catch (err) {
    console.error("Failed to load skin report in context resolver:", err);
  }

  candidateIds = Array.from(new Set(candidateIds.filter(Boolean)));
  const recommendedProducts = await Product.find({ _id: { $in: candidateIds }, status: true }).lean();

  // Load cart items
  let cartProductIds: string[] = [];
  try {
    const cart = await getCart(input.userId);
    if (cart && Array.isArray(cart.items) && cart.items.length > 0) {
      cartProductIds = cart.items.map((i: any) => String(i.product?._id || i.product || i.productId)).filter(Boolean);
    }
  } catch (err) {
    console.error("Cart retrieval failed in context resolver:", err);
  }

  // Check if categories are mentioned in user text (e.g. cleanser, moisturizer)
  const categoriesInText: string[] = [];
  if (text.includes("cleanser") || text.includes("wash")) categoriesInText.push("cleanser");
  if (text.includes("moisturizer") || text.includes("moisturiser") || text.includes("lotion") || text.includes("cream")) categoriesInText.push("moisturizer");
  if (text.includes("sunscreen") || text.includes("sunblock") || text.includes("spf")) categoriesInText.push("sunscreen");
  if (text.includes("serum")) categoriesInText.push("serum");
  if (text.includes("toner") || text.includes("mist")) categoriesInText.push("toner");

  if (categoriesInText.length >= 2 && recommendedProducts.length >= 2) {
    const resolvedIds: string[] = [];
    for (const cat of categoriesInText) {
      const match = recommendedProducts.find(p => matchesCategory(p, cat));
      if (match) {
        resolvedIds.push(String(match._id));
      }
    }
    const uniqueResolved = Array.from(new Set(resolvedIds));
    if (uniqueResolved.length >= 2) {
      return {
        status: "resolved",
        productIds: uniqueResolved,
        source: "last_recommendation_by_category",
      };
    }
  }

  // Implicit compare products if recently recommended products exist
  if (recommendedProducts.length >= 2) {
    if (text.includes("compare") || text.includes("versus") || text.includes("vs") || text.includes("difference") || text.includes("these") || text.includes("those") || text.includes("last") || text.includes("recommend")) {
      return {
        status: "resolved",
        productIds: recommendedProducts.slice(0, 4).map((p) => String(p._id)),
        source: "last_recommended_products",
      };
    }
  }

  // Cart fallback
  if (cartProductIds.length >= 2) {
    if (text.includes("compare") || text.includes("versus") || text.includes("vs") || text.includes("difference")) {
      return {
        status: "needs_clarification",
        message: "Do you want me to compare the products in your cart?",
      };
    }
  }

  // If explicitMatches found exactly 1 product, ask for clarification
  if (explicitMatches.length === 1) {
    return {
      status: "needs_clarification",
      message: "I need at least two products to compare. Which second product should I compare it with?",
    };
  }
  if (uniqueResolvedFromSplit.length === 1) {
    return {
      status: "needs_clarification",
      message: "I need at least two products to compare. Which second product should I compare it with?",
    };
  }

  if (recommendedProducts.length === 1) {
    return {
      status: "needs_clarification",
      message: "I need at least two products to compare. Which second product should I compare it with?",
    };
  }

  // No context
  return {
    status: "needs_clarification",
    message: "Which products would you like to compare? You can name two products, choose from your recommendations, or compare items in your cart.",
  };
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesCategory(p: any, cat: string) {
  const pc = (p.productCategory || "").toLowerCase();
  const name = (p.name || "").toLowerCase();
  if (cat === "cleanser") {
    return pc === "cleanser" || pc === "face_wash" || name.includes("cleanser") || name.includes("wash");
  }
  if (cat === "moisturizer") {
    return pc === "moisturizer" || pc === "lotion" || pc === "barrier_cream" || pc === "balm" || name.includes("moisturizer") || name.includes("moisturiser") || name.includes("lotion") || name.includes("cream");
  }
  if (cat === "sunscreen") {
    return pc === "sunscreen" || name.includes("sunscreen") || name.includes("sunblock") || name.includes("spf");
  }
  if (cat === "serum") {
    return pc === "serum" || name.includes("serum");
  }
  if (cat === "toner") {
    return pc === "toner" || pc === "hydrating_mist" || name.includes("toner") || name.includes("mist");
  }
  return pc === cat || name.includes(cat);
}
