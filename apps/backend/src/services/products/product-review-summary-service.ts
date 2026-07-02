import { Types } from "mongoose";
import { Product } from "../../models/product";
import { Review } from "../../models/review";
import { ReviewStatus } from "../../enums/review";
import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { openAiKeyConfigured } from "../../env";

export type ProductReviewSummary = {
  productId: string;
  productName: string;
  hasReviews: boolean;
  reviewCount: number;
  averageRating?: number;
  summary: string;
  pros: string[];
  cons: string[];
  source: "real_reviews" | "catalog_attributes" | "unavailable";
};

export async function getProductReviewSummary(
  productId: string,
  limit = 20
): Promise<ProductReviewSummary> {
  if (!Types.ObjectId.isValid(productId)) {
    return {
      productId,
      productName: "Unknown Product",
      hasReviews: false,
      reviewCount: 0,
      summary: "Invalid product identifier provided.",
      pros: [],
      cons: [],
      source: "unavailable",
    };
  }

  const product = await Product.findOne({ _id: new Types.ObjectId(productId), status: true })
    .select({ _id: 1, name: 1, slug: 1, description: 1, productCategory: 1, skinTypes: 1, concerns: 1, safetyProfile: 1 })
    .lean();

  if (!product) {
    return {
      productId,
      productName: "Unknown Product",
      hasReviews: false,
      reviewCount: 0,
      summary: "Product was not found or is inactive in the catalog.",
      pros: [],
      cons: [],
      source: "unavailable",
    };
  }

  // Query reviews
  const reviews = await Review.find({
    product: product._id,
    status: ReviewStatus.APPROVED,
  })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select({ rating: 1, comment: 1 })
    .lean();

  if (reviews.length === 0) {
    // Return catalog attributes summary
    const concernsStr = product.concerns?.length ? product.concerns.join(", ") : "general skincare support";
    const skinTypesStr = product.skinTypes?.length ? product.skinTypes.join(", ") : "all skin types";
    
    return {
      productId: String(product._id),
      productName: product.name,
      hasReviews: false,
      reviewCount: 0,
      averageRating: 0,
      summary: `I do not have real customer review data for this product yet. Based on the catalog record, this product is a gentle ${product.productCategory || "item"} for ${skinTypesStr} support. It is formulated to target ${concernsStr}. It appears suitable for conservative routines, but introduce one new product at a time and stop if irritation appears.`,
      pros: [
        `Formulated for: ${skinTypesStr}`,
        `Targets skin concerns: ${concernsStr}`,
        `Category: ${product.productCategory || "Skincare support"}`,
      ],
      cons: [
        "Real customer review data is not yet available in the system catalog database.",
      ],
      source: "catalog_attributes",
    };
  }

  // We have reviews! Compute average rating
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  const averageRating = sum / reviews.length;

  let summary = "";
  let pros: string[] = [];
  let cons: string[] = [];

  // Try to use OpenAI to summarize the real reviews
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
          `You are a review summarizer for SkinAgent, a non-diagnostic skincare e-commerce platform.
Summarize the user-provided customer reviews honestly.
Do not invent facts, customer names, or claims. Keep the tone completely non-diagnostic.
Return JSON format exactly matching:
{
  "summary": "Concise paragraph summarizing overall customer sentiment and product performance.",
  "pros": ["Pro point 1", "Pro point 2"],
  "cons": ["Con point 1", "Con point 2"]
}`
        ),
        new HumanMessage(
          `Product: ${product.name}
Reviews count: ${reviews.length}
Average rating: ${averageRating.toFixed(1)}/5 stars
Reviews:
${reviews.map((r, i) => `[Review ${i+1}] Rating: ${r.rating}/5, Comment: ${r.comment}`).join("\n")}`
        ),
      ]);

      const raw = typeof response.content === "string" ? response.content : JSON.stringify(response.content);
      const parsed = JSON.parse(raw.trim().replace(/```json|```/g, ""));
      
      summary = parsed.summary || "";
      pros = parsed.pros || [];
      cons = parsed.cons || [];
    } catch (err) {
      console.error("[getProductReviewSummary] OpenAI review summary failed", err);
    }
  }

  // Fallback to deterministic review summary if OpenAI is missing or failed
  if (!summary) {
    const highRatings = reviews.filter((r) => r.rating >= 4);
    const lowRatings = reviews.filter((r) => r.rating <= 2);

    summary = `Based on ${reviews.length} customer review(s), this product has an average rating of ${averageRating.toFixed(1)}/5 stars. Customers generally discuss its usability and skincare feel.`;
    
    pros = highRatings.length
      ? highRatings.slice(0, 3).map((r) => r.comment.slice(0, 60) + (r.comment.length > 60 ? "..." : ""))
      : ["Generally positive catalog characteristics."];
      
    cons = lowRatings.length
      ? lowRatings.slice(0, 3).map((r) => r.comment.slice(0, 60) + (r.comment.length > 60 ? "..." : ""))
      : ["Few negative feedback points registered."];
  }

  return {
    productId: String(product._id),
    productName: product.name,
    hasReviews: true,
    reviewCount: reviews.length,
    averageRating,
    summary,
    pros,
    cons,
    source: "real_reviews",
  };
}
