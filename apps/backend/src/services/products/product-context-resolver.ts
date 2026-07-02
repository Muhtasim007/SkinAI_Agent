import { Types } from "mongoose";
import { Product } from "../../models/product";
import { Message } from "../../models/message";
import { getCart } from "../cart-service";
import { INTERNAL_RECOVERY_DEBUG_TEXT } from "../../utils/internal-debug-messages";

export type ProductContextResolution =
  | { status: "resolved_single"; productId: string; source: string }
  | { status: "resolved_multiple"; productIds: string[]; source: string }
  | { status: "needs_clarification"; message: string }
  | { status: "not_found"; message: string };

export async function resolveProductContext(input: {
  userText: string;
  userId: string;
  conversationId?: string;
}): Promise<ProductContextResolution> {
  const text = input.userText.toLowerCase().trim();

  // 1. Check explicit matches in userText
  const allProducts = await Product.find({ status: true })
    .select({ _id: 1, name: 1, slug: 1 })
    .lean();

  const explicitMatches = allProducts.filter((p) => {
    const nameLower = p.name.toLowerCase();
    const slugLower = p.slug.toLowerCase();
    
    // Check for exact word matches or substring containment
    const nameRegex = new RegExp(`\\b${escapeRegex(nameLower)}\\b`, "i");
    const slugRegex = new RegExp(`\\b${escapeRegex(slugLower)}\\b`, "i");
    
    return nameRegex.test(text) || slugRegex.test(text) || text.includes(slugLower);
  });

  if (explicitMatches.length === 1) {
    return {
      status: "resolved_single",
      productId: String(explicitMatches[0]._id),
      source: "explicit_text_mention",
    };
  }

  if (explicitMatches.length > 1) {
    return {
      status: "resolved_multiple",
      productIds: explicitMatches.map((p) => String(p._id)),
      source: "explicit_text_mention",
    };
  }

  // 2. Load last recommended products in conversation
  let lastRecommendedIds: string[] = [];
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

    const productEvidence = lastAssistantMessage?.metadata?.productEvidence || [];
    if (Array.isArray(productEvidence) && productEvidence.length > 0) {
      lastRecommendedIds = productEvidence.map((ev: any) => String(ev.product?.id || ev.productId || ev._id)).filter(Boolean);
    }
  }

  // 3. Load cart items
  let cartProductIds: string[] = [];
  try {
    const cart = await getCart(input.userId);
    if (cart && Array.isArray(cart.items) && cart.items.length > 0) {
      cartProductIds = cart.items.map((i: any) => String(i.product?._id || i.product || i.productId)).filter(Boolean);
    }
  } catch (err) {
    console.error("[resolveProductContext] failed to retrieve cart items", err);
  }

  // 4. Handle context resolution for review summaries
  if (text.includes("review") || text.includes("summarize") || text.includes("feedback") || text.includes("rating")) {
    if (text.includes("cart") && cartProductIds.length > 0) {
      return {
        status: "resolved_single",
        productId: cartProductIds[0],
        source: "cart_item",
      };
    }
    if ((text.includes("recommend") || text.includes("last")) && lastRecommendedIds.length > 0) {
      return {
        status: "resolved_single",
        productId: lastRecommendedIds[0],
        source: "latest_recommendation",
      };
    }
    
    // Default fallbacks if neither is explicitly named
    if (lastRecommendedIds.length === 1) {
      return {
        status: "resolved_single",
        productId: lastRecommendedIds[0],
        source: "latest_recommendation",
      };
    }
    if (cartProductIds.length === 1) {
      return {
        status: "resolved_single",
        productId: cartProductIds[0],
        source: "cart_item",
      };
    }

    if (lastRecommendedIds.length > 1) {
      const names = lastRecommendedIds.map(id => allProducts.find(p => String(p._id) === id)?.name).filter(Boolean);
      return {
        status: "needs_clarification",
        message: `Which product should I summarize reviews for? You can name one of your recently recommended products: ${names.join(", ")}.`,
      };
    }

    return {
      status: "needs_clarification",
      message: "Which product should I summarize reviews for? You can name a product or choose one from your recommendations/cart.",
    };
  }

  // 5. Handle context resolution for product comparison
  if (text.includes("compare") || text.includes("versus") || text.includes("vs") || text.includes("difference")) {
    const { resolveCompareContext } = await import("./product-compare-context-resolver");
    const compareRes = await resolveCompareContext(input);
    if (compareRes.status === "resolved") {
      if (compareRes.productIds.length === 1) {
        return {
          status: "resolved_single",
          productId: compareRes.productIds[0],
          source: compareRes.source,
        };
      }
      return {
        status: "resolved_multiple",
        productIds: compareRes.productIds,
        source: compareRes.source,
      };
    }
    if (compareRes.status === "needs_clarification") {
      return {
        status: "needs_clarification",
        message: compareRes.message,
      };
    }
    return {
      status: "not_found",
      message: compareRes.message,
    };
  }

  return {
    status: "not_found",
    message: "No product context could be resolved. Please specify product names or slugs.",
  };
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
