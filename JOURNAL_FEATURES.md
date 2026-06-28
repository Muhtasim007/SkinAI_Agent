# Journal Features

## Database-Backed Features

- User accounts use the `User` model.
- Sessions use the `Session` model with hashed opaque tokens and HttpOnly cookies.
- Safe audit events use the `AuditLog` model.
- Cart and cart item management use the `Cart` model.
- Checkout preparation and sandbox confirmation use the `CheckoutSession` model.
- Sandbox orders and tracking events use the `Order` model.
- Structured skin reports use the `SkinReport` model.
- Recommendation grounding and hallucination guard results use the `RecommendationGrounding` model.
- User-safe action traces and tool logs use `AgentActionTrace` and `AgentToolCall`.
- Feedback uses `Feedback`.
- Evaluation notes use `EvaluationLog`.
- Order history is user-level and remains visible across chats through `GET /api/orders`.
- The demo catalog includes at least 1000 synthetic skincare SKUs with safety metadata.
- Recommendation grounding stores the selected skin-condition profile and ranking metadata.
- Curated ingredient evidence uses the `IngredientEvidence` model and is shown through product-card evidence drawers.
- Optional user preferences use the `UserPreference` model and are scoped to the authenticated account.

## Authentication And Authorization

- Register, login, logout, logout-all, profile update, password change, forgot password, and reset password are database-backed.
- Protected app data is scoped to the authenticated user.
- Optional local demo mode is controlled by `ALLOW_DEMO_USER=true`.
- Demo data migration is offered after login/registration from demo mode and never runs automatically.
- Admin/researcher dashboards are role-gated. AgentOps and evaluation dashboards show anonymized operational metrics.
- The Admin Portal dashboard under `/admin` is fully functional with tabs for Dashboard (with MongoDB collection counts verification), Users (with role/status management and session revocation), Products (catalog price/stock and status overrides), Orders, Reports, Agent Runs, Safety monitoring, Audit Logs, and Evaluation.
- Admin management endpoints are role-gated under `/api/admin/*`.
- The browser never stores session tokens in localStorage; sessions are kept in HttpOnly cookies.

## Privacy and Image Quality (Face Gatekeeper v2)

- The browser performs lightweight quality checks (resolution, brightness, contrast, sharpness, face size ratio, face centeredness, single/multi-face detection).
- Low quality files (FAIL status) are blocked client-side. Usable but suboptimal files (WARNING status) can proceed.
- Real quality-control metrics (status, scores, warnings, recapture advice) are logged to MongoDB `AuditLog` and saved to `SkinReport`.
- The system does not store raw image binary, base64 image data, object URLs, face crops, or local file paths. Client object URLs are used only for preview and are revoked.

## Medical Safety

All skincare outputs are non-diagnostic. High-risk or uncertain results use consultation-first or gentle-care guidance and avoid cure, guarantee, prescription, or diagnosis claims.

## Condition-Aware Recommendations

The recommender uses explicit skin-condition-wise profiles:

- Unknown or `UNCERTAIN`: conservative cleanser, moisturizer, and sunscreen support.
- High-risk acne: consultation-first gentle support only.
- Mild/moderate acne: cleanser, moisturizer, sunscreen, plus optional gentle acne-support product.
- Pores: pore/oil-control supportive routine.
- Wrinkles: hydration and sun-protection focused supportive routine.
- Spots/dark spots: sun-protection and gentle brightening-support routine.
- Normal: basic daily skin-support routine adapted by skin type.

Ranking is safety-first and diversity-aware. It applies category quota, skin type and condition matching, budget, rating/review signals, stock, and a novelty penalty for recently recommended products when safe alternatives exist. Safety always overrides diversity.

## Ingredient Evidence Drawer

- Recommended product cards include `View Evidence`.
- Evidence is loaded from authenticated `/api/evidence/product/:productId` or `/api/evidence/product/slug/:slug` endpoints.
- Drawer content includes ingredient breakdown, routine role, why selected, safety notes, curated ingredient notes, source metadata, missing-evidence disclosure, and a non-diagnostic disclaimer.
- Citation safety rule: the app uses curated local records first and never asks an LLM to invent PubMed links or external citations.
- Patient View keeps source metadata behind a Sources control; Expert View shows evidence strength, source type, concern tags, and triage compatibility.

## Expert View XAI

- Real Grad-CAM, Grad-CAM++, and EigenCAM can be generated on demand from the current session image through the external Colab/ngrok XAI service.
- XAI overlays are non-diagnostic model-gradient visualizations. They are not lesion segmentation and are not stored.
- Image rendering normalizes both raw base64 and already-prefixed data URLs to prevent broken image cards.
- Heatmap and Overlay are now the primary Expert View display; Original and model input preview are collapsed by default.
- If the service is disabled, unavailable, or the current session image is gone, the app shows a clear unavailable state while the main analysis/report/recommendation flow continues.
- `HIGH_RISK` and `UNCERTAIN` flows flag active/caution ingredients as incompatible under the prototype safety policy while gentle barrier-support ingredients remain compatible.

## PDF Reports

PDFs are generated from MongoDB report records at `/api/reports/:reportId/pdf` with `Content-Type: application/pdf`.

## Navigation And Public Landing

- Mobile `More` now opens a feature sheet instead of toggling Preferences directly.
- The feature sheet exposes user tools and role-gated admin/research shortcuts with accessible buttons/links.
- The public landing page now showcases the current roadmap features with CSS-only animation, reduced-motion support, and safe non-diagnostic wording.
- The account dropdown language selector now uses responsive option cards so English, বাংলা, and Banglish remain inside the menu at narrow widths.
- The landing page now includes animated sections for Face Gatekeeper v2, Expert View XAI, evidence-informed product support, privacy-safe reports, journey/routine tracking, sandbox commerce, and admin/research previews.

## Resilient Agentic Safety Architecture

- **Emergency Framework Bypasses**: Feature flags (`AGENTIC_FRAMEWORK_ENABLED` and `CRITIC_REVIEW_ENABLED`) allow completely bypassing LLM-agent planning and LLM critic safety review loops, reverting to a deterministic validator and standard shopping executor.
- **Fail-Safe Try/Catch Critic Loops**: The LLM critic review step runs inside try/catch blocks; any OpenAI connection or rate limit failure defaults safely to the deterministic validator or the initial draft text.
- **Robust Client Network Parsing**: Client-side fetch helper checks `res.ok`, uses `parseJsonSafely` to decode text/json, redirects to login on 401/expired cookies, and outputs user-friendly connection errors when the backend is offline.
- **Animated Skin-Scan Orb**: The landing page's circular CSS-only face outline and moving scan line animations use CSS isolation contexts to render reliably without causing overlaps, page layout shifts, or mobile horizontal overflow.

## Known Catalog Limitation

The product catalog is synthetic/demo data unless connected to a real e-commerce catalog. Product recommendations are non-diagnostic skincare guidance and not medical treatment.
