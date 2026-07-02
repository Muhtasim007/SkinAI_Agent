import assert from "node:assert/strict";
import { dedupeAttachments } from "../../apps/client/lib/chat/dedupeAttachments";
import { mergeMessagesById } from "../../apps/client/lib/chat/mergeMessages";
import {
  dedupeRecommendedProducts,
  isGenericCartAddRequest,
  matchSpecificRecommendedProducts,
  toRecommendedProductSummary,
} from "../../apps/backend/src/services/cart-recommendation-context";

const cartDuplicates = dedupeAttachments([
  { type: "cart_confirmation", actionId: "a1", productId: "p1", status: "pending" },
  { type: "cart_confirmation", actionId: "a1", productId: "p1", status: "pending" },
]);
assert.equal(cartDuplicates.length, 1, "cart confirmations dedupe by actionId");

const productDuplicates = dedupeAttachments([
  { type: "cart_confirmation", productId: "p1", status: "pending" },
  { type: "cart_confirmation", productId: "p1", status: "pending" },
]);
assert.equal(productDuplicates.length, 1, "cart confirmations dedupe by productId/status");

const multipleCartConfirmations = dedupeAttachments([
  { type: "cart_confirmation", actionId: "a1", productId: "cleanser-1", status: "pending" },
  { type: "cart_confirmation", actionId: "a2", productId: "moisturizer-1", status: "pending" },
  { type: "cart_confirmation", actionId: "a3", productId: "sunscreen-1", status: "pending" },
]);
assert.equal(multipleCartConfirmations.length, 3, "unique cart confirmations render as multiple cards");

const reportDuplicates = dedupeAttachments([
  { type: "report", reportId: "REP-1", title: "Latest" },
  { type: "report", reportId: "REP-1", pdfUrl: "/api/reports/REP-1/pdf" },
]);
assert.equal(reportDuplicates.length, 1, "reports dedupe by reportId");
assert.equal(reportDuplicates[0].pdfUrl, "/api/reports/REP-1/pdf", "latest report fields merge");

const mergedMessages = mergeMessagesById(
  [
    {
      id: "temp",
      tempId: "temp",
      role: "assistant",
      content: "",
      metadata: { clientRequestId: "req-1" },
      attachments: [{ type: "report", reportId: "REP-1" }],
    },
  ] as any,
  [
    {
      id: "db-message",
      role: "assistant",
      content: "I found your latest report.",
      metadata: { clientRequestId: "req-1" },
      attachments: [{ type: "report", reportId: "REP-1" }],
    },
  ] as any,
);
assert.equal(mergedMessages.length, 1, "SSE final and recovery merge by clientRequestId");
assert.equal(mergedMessages[0].attachments?.length, 1, "merged messages dedupe attachments");

const recommendedProducts = dedupeRecommendedProducts([
  toRecommendedProductSummary({
    productId: "p-cleanser",
    slug: "daily-cleanser-0017",
    name: "Daily Cleanser 0017 for All Skin",
    price: 40.65,
    category: "cleanser",
    safetyProfile: "gentle_support",
  }),
  toRecommendedProductSummary({
    productId: "p-cleanser",
    slug: "daily-cleanser-0017",
    name: "Daily Cleanser 0017 for All Skin",
    price: 40.65,
    category: "cleanser",
  }),
  toRecommendedProductSummary({
    productId: "p-moisturizer",
    slug: "barrier-moisturizer-0020",
    name: "Barrier Moisturizer 0020",
    price: 32,
    category: "moisturizer",
  }),
  toRecommendedProductSummary({
    productId: "p-sunscreen",
    slug: "daily-sunscreen-0033",
    name: "Daily Sunscreen 0033",
    price: 25,
    category: "sunscreen",
  }),
]);
assert.equal(recommendedProducts.length, 3, "duplicate recommended products dedupe by stable product ID");
assert.equal(isGenericCartAddRequest("add to cart"), true, "plain add to cart is generic");
assert.equal(isGenericCartAddRequest("add recommended products to cart"), true, "recommended products phrase is generic");
assert.equal(isGenericCartAddRequest("add the cleanser to cart"), false, "category-specific add is not generic");
assert.deepEqual(
  matchSpecificRecommendedProducts("add the cleanser to cart", recommendedProducts).map((product) => product.productId),
  ["p-cleanser"],
  "category-specific cart add resolves only matching recommendation",
);
assert.deepEqual(
  matchSpecificRecommendedProducts("add Daily Cleanser 0017 to cart", recommendedProducts).map((product) => product.productId),
  ["p-cleanser"],
  "name-specific cart add resolves only matching recommendation",
);

console.log("attachment dedupe smoke cases passed");
