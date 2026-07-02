# Product Recommendation and Cart Workflow

## Product Catalog

The product system uses a database-backed catalog. In local/demo setups, products may be synthetic or seeded records. Recommendations must be grounded in these records and should not invent products, reviews, ratings, ingredients, or claims.

## Recommendation Workflow

1. User request and optional visual context are interpreted.
2. Safety triage determines allowed recommendation profile.
3. Product search and ranking select candidate products.
4. Unsafe or unsuitable products are filtered.
5. Product evidence cards are created from database fields.
6. Safe recommended product metadata is stored for later comparison or cart requests.

## Safety Profiles

Products may include safety profiles such as gentle support, basic support, active caution, avoid uncertain, or avoid high risk. High-risk and uncertain states prefer conservative support products.

## Hallucination Guard

Recommendations are database-grounded. If the LLM is used for wording, selected products are validated against the catalog before display.

## Product Compare

Product comparison can use explicit product names, slugs, IDs, or the latest recommendations. It retrieves product records and compares only known fields.

## Review Summary

Review summaries should use real review data when available. If reviews are unavailable, the system may provide a catalog-attribute fallback and should disclose missing review evidence.

## Add-To-Cart Approval Workflow

Cart updates require user approval.

Generic request:

- If the latest assistant response recommended multiple unique products, `add to cart` creates one pending confirmation per unique product.
- The user approves or declines each product independently.
- Cart is updated only after approval.

Specific request:

- If the user names a product, slug, ID, or category such as cleanser, the resolver narrows to matching recommendation(s).

Deduplication:

- Products are deduped by product ID first, slug second, and name fallback.
- Pending actions are reused when an equivalent pending action already exists.

## Cart and Orders

The cart badge reflects approved cart items. Checkout is sandbox-only and creates order records for demo/testing purposes. This should not be framed as medical purchase advice.
