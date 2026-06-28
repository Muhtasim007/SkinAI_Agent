# Project Documentation

## Architecture

The project uses a Hono backend, MongoDB/Mongoose persistence, a Next client, and a LangChain/OpenAI agent foundation. The journal upgrade adds production-style modules without replacing the existing product, review, conversation, message, skin-analysis, or agent code.

## Backend Routes

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `POST /api/auth/logout-all`
- `PATCH /api/auth/profile`
- `PATCH /api/auth/password`
- `GET /api/cart`
- `POST /api/cart/items`
- `PATCH /api/cart/items/:productId`
- `DELETE /api/cart/items/:productId`
- `DELETE /api/cart`
- `POST /api/checkout/prepare`
- `POST /api/checkout/confirm`
- `GET /api/checkout/:checkoutSessionId`
- `GET /api/orders`
- `GET /api/orders/latest`
- `GET /api/orders/:orderNumber`
- `GET /api/recommendation-grounding/latest`
- `POST /api/reports`
- `GET /api/reports`
- `GET /api/reports/:reportId`
- `GET /api/reports/:reportId/pdf`
- `GET /api/evidence/product/:productId`
- `GET /api/evidence/product/slug/:slug`
- `POST /api/feedback`
- `GET /api/feedback`
- `GET /api/agent-ops`
- `POST /api/evaluation/logs`
- `GET /api/evaluation/logs`
- `GET /api/admin/dashboard`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:userId/role`
- `PATCH /api/admin/users/:userId/status`
- `POST /api/admin/users/:userId/logout-all`
- `GET /api/admin/products`
- `PATCH /api/admin/products/:productId`
- `GET /api/admin/orders`
- `GET /api/admin/reports`
- `GET /api/admin/audit-logs`
- `GET /api/admin/agent-runs`
- `GET /api/admin/safety`

## MongoDB Models

Added models: `User`, `Session`, `AuditLog`, `Cart`, `CheckoutSession`, `Order`, `SkinReport`, `RecommendationGrounding`, `IngredientEvidence`, `AgentActionTrace`, `AgentToolCall`, `Feedback`, `UserPreference`, and `EvaluationLog`.

After registering, logging in, or running the admin seed, the following standard collections should exist:
- `users`
- `sessions`
- `auditlogs`

Additionally, standard application collections remain preserved:
- `conversations`, `messages`, `carts`, `checkoutsessions`, `orders`, `skinreports`, `recommendationgroundings`, `ingredientevidences`, `agentactiontraces`, `agenttoolcalls`, `products`, `reviews`, `feedbacks`, `evaluationlogs`, `userpreferences`

## Authentication And Access Control

The app uses same-app database-backed authentication. Users are stored in MongoDB with unique normalized email addresses and password hashes. Sessions are stored in MongoDB as hashes of opaque session tokens and delivered to the browser in HttpOnly cookies. Client code stores only the safe user object returned by `GET /api/auth/me`; it does not store session tokens in localStorage.

Protected routes include chat, conversations, cart, checkout, orders, reports, preferences, agent traces, recommendation grounding, feedback, and report compare/trends. These routes use the authenticated `userId` from the session and never trust `x-user-id` in production. User-owned queries include `userId` filters for conversations, messages, carts, checkout sessions, orders, reports, recommendation grounding records, action traces, tool calls, feedback, evaluation logs, and preferences.

Optional local demo mode is controlled by `ALLOW_DEMO_USER=true`. When disabled, unauthenticated protected API calls return `401`. When enabled, unauthenticated local requests use isolated `demo-user` data and the UI shows demo mode. After login or registration from demo mode, the client offers to move demo chats, carts, orders, reports, recommendation grounding, traces, feedback, evaluation logs, and preferences into the authenticated account.

Admin/researcher routes are role-gated. `/api/agent-ops` and `/api/evaluation/logs` return operational metrics only to admin or researcher accounts. Researcher responses omit user email and raw personal data. `/api/admin/products` and `/api/admin/users` require the `admin` role.

## Audit Logs

Safe audit events are stored in `AuditLog` for login success/failure, logout, password reset request/completion, profile updates, preference updates, report view/download, checkout confirmation, and order view. Audit records store hashed IP/user-agent context and safe metadata only. Passwords, raw images, base64, object URLs, API keys, and hidden prompts are never logged.

## Agent Tools

Added LangChain-compatible tools: `cart_view`, `cart_add_item`, `cart_update_item`, `cart_remove_item`, `cart_clear`, `checkout_prepare`, `checkout_confirm`, `order_tracking`, `order_history`, `report_generate`, `report_history`, `report_pdf_link`, and `feedback_create`.

## Safety Triage

`computeSafetyTriage` maps missing/partial visual API results to `UNCERTAIN`, mild/moderate acne to `MODERATE_RISK`, severe/very severe acne and doctor-consultation policy to `HIGH_RISK`, and stable non-acne results to `LOW_RISK`.

## Recommendation Grounding

Recommendations are selected from database candidates and validated by ID/slug. Invalid selections are removed. If no valid selection remains, the system falls back to safe database choices and records `hallucinationGuard: "fallback_used"`.

The recommendation pipeline uses explicit skin-condition-wise recommendation profiles and condition-aware safety-first diversity ranking. Profiles define core categories, optional categories, preferred concerns, excluded concerns/keywords, and allowed safety profiles for unknown/uncertain, high-risk acne, mild/moderate acne, pores, wrinkles, spots/dark spots, and normal results. Ranking applies safety compatibility first, then skin type and concern match, category quota, budget, rating/review count, stock, category diversity, and a novelty penalty for products recently recommended in the last five `RecommendationGrounding` records.

Safety always overrides diversity and LLM preference. For `UNCERTAIN` and `HIGH_RISK`, recommendations are restricted to gentle/basic support cleanser, moisturizer, sunscreen, barrier cream, lotion, or face wash products.

## Ingredient Evidence and Citation Safety

Recommended product cards include a `View Evidence` drawer backed by curated local `IngredientEvidence` records. The drawer shows product metadata, routine role, ingredient breakdown, why the product was selected, safety notes, source metadata, missing-evidence disclosure, and a non-diagnostic disclaimer.

Evidence endpoints are authenticated and return only product metadata plus curated evidence records. They do not expose raw images, private reports, hidden prompts, API keys, or user personal data.

The evidence database is seeded with curated internal notes for common cosmetic skincare ingredients such as ceramides, glycerin, hyaluronic acid, panthenol, niacinamide, zinc oxide, salicylic acid, retinol, benzoyl peroxide, azelaic acid, glycolic acid, lactic acid, and vitamin C. External PubMed or guideline links are never fabricated. If no curated record exists for an ingredient, the drawer shows an empty or missing-evidence state instead of inventing citations.

For `HIGH_RISK` or `UNCERTAIN` triage, gentle barrier-support ingredients remain compatible, while stronger active ingredients are flagged as caution/incompatible by the prototype safety policy unless clinician-guided.

## Cart, Checkout, Orders

Cart state is persisted in MongoDB. Checkout is sandbox-only and requires explicit acceptance of checkout, non-medical disclaimer, and sandbox/no-payment flags. Confirming checkout creates an order with `ORD-YYYYMMDD-XXXX` and tracking number `TRK-XXXXXX`.

Order history is user-level commerce history and persists across chats. `GET /api/orders` returns all orders for the current user sorted newest first, and `GET /api/orders/latest` returns the latest user-level order regardless of conversation.

## Synthetic Catalog

The seed generates at least 1000 synthetic skincare SKUs with category, skin type, concern, safety profile, active-treatment, triage-avoidance, stock, rating, and review-count metadata. The catalog is synthetic/demo data for the research prototype unless connected to a real e-commerce catalog.

## Reports and Face Gatekeeper v2

Reports store structured skin-analysis summaries, upload metadata, face gatekeeper v2 quality-control results, safety triage, selected product IDs/slugs, routine guidance, explainability notes, privacy statements, disclaimer, and deterministic SHA-256 report hash. PDFs are generated from the stored report.

The Face Gatekeeper v2 checks resolution, lighting luminance, contrast standard deviation, Laplacian blur, face size coverage, centeredness, and single vs multi-face detection. Low quality uploads (FAIL) are blocked client-side. PASS or WARNING uploads are permitted to call downstream skin APIs, and privacy-safe quality metrics are saved.

## Client

The chat UI loads cart, checkout, order, report history, grounding, product evidence, and action trace from backend APIs. It does not use localStorage as a source of truth.

Standalone protected client routes are available for `/chat`, `/reports`, `/orders`, `/cart`, `/preferences`, `/agent-ops`, and `/account`. The cart, orders, reports, and preferences pages open the corresponding authenticated chat workspace panels.

## Run Commands

### Admin Bootstrapping
To create the initial admin and researcher users, set the following environment variables in your `.env` or export them, then run the bootstrap script:
- `ADMIN_EMAIL` (default: `admin@skinagent.local`)
- `ADMIN_PASSWORD` (required)
- `ADMIN_NAME` (default: `SkinAgent Admin`)
- `RESEARCHER_EMAIL` (default: `researcher@skinagent.local`)
- `RESEARCHER_PASSWORD` (optional)
- `RESEARCHER_NAME` (default: `Researcher`)

```sh
cd apps/backend
bun run seed:admin
```

Admins and researchers log in through the normal `/login` page on the client. Admin-only pages are available under `/admin`. Normal registration always creates only the `user` role.

### General Running
```sh
cd apps/backend
bun run seed
bun run seed:evidence
bun run dev
```

```sh
cd apps/client
bun run dev
```

When Bun is unavailable, TypeScript can be checked with:

```sh
npx tsc --noEmit -p apps/backend/tsconfig.json
npx tsc --noEmit -p apps/client/tsconfig.json
```

## Known Limitations

- The deterministic fallback recommendation path is intentionally conservative and does not attempt hidden reasoning.
- Visual API quality depends on upstream API availability and uploaded image quality.
- Checkout is sandbox-only and does not integrate with payment processors.
- Product catalog data is synthetic/demo inventory unless connected to a real commerce catalog.
- Product recommendations are non-diagnostic skincare guidance and are not medical treatment.
- Ingredient evidence is curated, general cosmetic skincare support and is not a diagnosis, prescription, treatment guarantee, or fake citation system.

## Real XAI Visual Explanation

- Expert View supports on-demand Grad-CAM, Grad-CAM++, and EigenCAM through the configured external Colab/ngrok endpoint.
- The XAI image viewer normalizes session-only image values so both raw base64 and full data URLs render correctly.
- Heatmap and Overlay are the primary Expert View cards. Original session preview and model input preview live inside a collapsed Advanced image references section.
- The current uploaded `File` stays in React memory only for the active analysis session. Saved reports cannot regenerate XAI because raw images are not stored.
- The backend proxy forwards multipart fields to the external service and includes `ngrok-skip-browser-warning: true`.
- Heatmap, overlay, original preview, and model-input preview base64 values are session-only response data. They are not stored in MongoDB, localStorage, reports, audit logs, PDFs, or exports.
- The UI never generates fake heatmaps, fake detector boxes, or decorative visual evidence.
- Email verification and production email delivery for password reset are placeholders unless an email provider is configured.
- This is a research prototype, not a medical device.

## Navigation And Landing UX

- Mobile `More` opens a bottom feature sheet. Preferences, Privacy Center, Cart, Reports, Orders, Journey, Routine, Compare, Evidence, Account, and role-gated admin tools are explicit selections inside the sheet.
- Desktop `More` remains a popover and does not auto-open Preferences.
- The account menu language selector is contained inside the dropdown as stacked option cards for English, বাংলা, and Banglish. It uses the existing `skinagent.locale` localStorage/event bridge.
- The pre-login landing page was redesigned around Face Gatekeeper v2, real Expert View XAI, safety-aware product recommendations, reports, journey/routine support, evidence notes, and privacy boundaries.
- Landing page XAI visuals are clearly labeled as illustrative preview content, not real analysis output.
- Landing page product, report, and admin/research previews use synthetic/demo interface data only and do not expose real user data.

## Safety, Resiliency, & Fallbacks

- **Emergency Flags**: The agentic framework and LLM safety critics are optional layers controlled by environment variables (`AGENTIC_FRAMEWORK_ENABLED` and `CRITIC_REVIEW_ENABLED`), defaulting to stable fallback behaviors if not set to `"true"`.
- **Resilient Chat Fallbacks**: If the agentic framework is disabled or if LLM safety critic loop API calls throw, the backend routes requests safely through a try/catch wrapped deterministic validator and standard LangChain shopping executor, ensuring chat continuity.
- **Robust client-side fetch helper**: Uses `parseJsonSafely` to handle malformed or non-JSON server error responses without crashing the client, intercepting session expirations to redirect users to login.
- **Face Scan Orb**: The landing page's circular CSS-only face outline and moving scan line animations use CSS isolation contexts to render reliably without causing overlaps, page layout shifts, or mobile horizontal overflow.
