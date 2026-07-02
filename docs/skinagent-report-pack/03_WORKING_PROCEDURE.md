# Working Procedure

## Flow A - Text Chat

1. User sends a message from `/chat`.
2. Client sends the request to the backend with the active session cookie.
3. Backend creates or updates the conversation and message records.
4. Intent routing identifies chat, product, report, cart, privacy, search, or other supported requests.
5. The agent orchestrator or deterministic shortcut selects safe tools.
6. Guards verify safety, privacy, and tool-use constraints.
7. The assistant response is streamed back over SSE.
8. Patient View shows a clean response.
9. Expert View may show safe metadata, trace summaries, and evidence panels.

## Flow B - Image Upload

1. User uploads a facial image.
2. Client prepares multipart form data and safe metadata.
3. Raw image, base64, browser object URL, face crop, and local paths are not stored in MongoDB or reports.
4. Backend creates conversation and user message records.
5. Input quality is checked.
6. Visual APIs or optional local service run under timeouts.
7. PASS, WARNING, and FAIL outcomes are handled.
8. WARNING continues with a quality caveat when safe.
9. Uncertain output triggers conservative support.
10. Product recommendation is generated only when safe and grounded.
11. A non-diagnostic report can be generated from the latest usable analysis.

## Flow C - Product Recommendation

1. User text, optional visual context, preferences, and safety triage are considered.
2. Recommendation profile and safety profile are selected.
3. Product database is queried.
4. Unsafe or unsuitable products are filtered.
5. Product cards are generated from database records.
6. Routine builder groups the products into a conservative support routine.
7. Recommended product metadata is stored safely for later cart or comparison requests.

## Flow D - Product Compare

1. User asks to compare products.
2. Resolver uses explicit names, slugs, IDs, or latest recommendations.
3. Database records are retrieved.
4. Side-by-side comparison is generated.
5. The system does not invent reviews, ratings, ingredients, or unsupported claims.

## Flow E - Add To Cart

1. User asks to add to cart.
2. Backend resolves latest recommended products or a specific named product.
3. One pending confirmation is created or reused for each unique product.
4. User approves or declines each product.
5. Cart updates only after approval.
6. Status persists after refresh through message attachments and pending action records.

## Flow F - Report Generation

1. Latest analysis context is selected.
2. Report mode is determined.
3. Standard, uncertain support, high-risk escalation, or image-quality retake report is created.
4. Report ID and report metadata are stored.
5. Open Full Report and Download PDF Report actions are provided.
6. Report history can be opened from chat or `/reports`.

## Flow G - Agentic Evaluation

1. Scripted case is loaded.
2. Intent routing is evaluated.
3. Tool selection is checked.
4. Safety and privacy are verified.
5. Evidence completeness is scored by response mode.
6. Trace replay checks trajectory concordance.
7. Rubric scoring evaluates representative conversations.
8. Results are used for internal reliability reporting, not clinical validation.
