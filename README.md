# thesis-minimal

Database-backed multimodal skincare ecommerce assistant built with a Hono backend, MongoDB/Mongoose, LangChain/OpenAI tooling, and a Next.js client.

## What This Implements

- Product and review database search remains intact.
- Conversation and message persistence remains intact.
- Database-backed user accounts and MongoDB-backed sessions protect user-owned data.
- Skin analysis routes now tolerate partial visual API failure and include `apiSourceStatus`.
- Cart, checkout sessions, sandbox orders, order tracking, reports, report history, recommendation grounding, hallucination guard records, action traces, tool logs, feedback, and evaluation logs are persisted in MongoDB.
- The client does not use `localStorage` as a source of truth and never stores session tokens there.
- Report PDFs are generated from stored MongoDB report records.

## Apps

- `apps/backend`: Hono API on port `9000`.
- `apps/client`: Next.js chat and journal UI.

## Environment

Backend:

```sh
MONGO_URI=mongodb://localhost:27017
MONGO_DB_NAME=thesis_minimal
OPENAI_API_KEY=optional
OPENAI_MODEL=gpt-4.1-mini
CLIENT_ORIGIN=http://localhost:3000
ALLOW_DEMO_USER=false
```

Skin API URLs are optional; defaults remain in `apps/backend/src/services/skin-apis.ts`.

Optional Expert View XAI:

```sh
XAI_API_ENABLED=true
XAI_API_GRADCAM_URL=https://dubbed-machinist-reverend.ngrok-free.dev/xai/acne-severity/gradcam
XAI_API_TIMEOUT_MS=180000
```

The Colab/ngrok XAI endpoint must be running for Grad-CAM, Grad-CAM++, or EigenCAM generation. Main skin analysis, reports, recommendations, cart, orders, and PDF generation continue to work if the XAI service is disabled or unavailable. XAI images are session-only browser response data and are not stored.

Client:

```sh
NEXT_PUBLIC_BACKEND_URL=http://localhost:9000
```

## Run

### Admin Bootstrapping
Before running, set `ADMIN_PASSWORD` in your backend `.env` file (and optionally `ADMIN_EMAIL`, `ADMIN_NAME`, `RESEARCHER_EMAIL`, `RESEARCHER_PASSWORD`, `RESEARCHER_NAME`).
Then run:
```sh
cd apps/backend
bun run seed:admin
```
Admins and researchers log in through the normal `/login` page on the client. Admin-only pages are available under `/admin`. Normal registration always creates only the `user` role.

### General Running
```sh
cd apps/backend
bun run seed
bun run dev
```

```sh
cd apps/client
bun run dev
```

Open `/chat`. Protected pages redirect to `/login` unless the browser has a valid HttpOnly session cookie. For local-only demo fallback, set `ALLOW_DEMO_USER=true`; otherwise unauthenticated protected API calls return `401`.

### MongoDB Verification
After registering, logging in, or running the admin seed, the following collections should exist in MongoDB:
- `users`
- `sessions`
- `auditlogs`
Along with the standard application collections: `conversations`, `messages`, `carts`, `checkoutsessions`, `orders`, `skinreports`, `recommendationgroundings`, `agentactiontraces`, `agenttoolcalls`, `products`, `reviews`, `feedbacks`, `evaluationlogs`, `userpreferences`.

## Verification

```sh
npx tsc --noEmit -p apps/backend/tsconfig.json
npx tsc --noEmit -p apps/client/tsconfig.json
```

See `EVALUATION_PROTOCOL.md`, `JOURNAL_FEATURES.md`, `PROJECT_DOCUMENTATION.md`, and the JSON rubrics in `evaluation/`.

## Documentation Index

- [PROJECT_ATLAS.md](PROJECT_ATLAS.md) - Master overview, folder mapping, and route/model catalogs.
- [docs/SAFETY_AND_PRIVACY_ARCHITECTURE.md](docs/SAFETY_AND_PRIVACY_ARCHITECTURE.md) - Safe wording boundaries, image privacy rules, and Face Gatekeeper specifications.
- [docs/AGENTIC_AI_FRAMEWORK.md](docs/AGENTIC_AI_FRAMEWORK.md) - Safety-Grounded Reflective Tool-Orchestration Framework details.
- [docs/RUN_AND_TROUBLESHOOTING.md](docs/RUN_AND_TROUBLESHOOTING.md) - Database seeding, launch scripts, and troubleshooting matrix.
- [docs/API_REFERENCE_FULL.md](docs/API_REFERENCE_FULL.md) - Detailed catalog of Hono endpoints and JSON response shapes.
- [docs/DATA_FLOW_MAP.md](docs/DATA_FLOW_MAP.md) - Data transitions for chat, XAI, commerce, and logs.
- [docs/FRONTEND_COMPONENT_MAP.md](docs/FRONTEND_COMPONENT_MAP.md) - Complete React components listing.
- [docs/BACKEND_SERVICE_MAP.md](docs/BACKEND_SERVICE_MAP.md) - Mappings of backend business logic services and their fallbacks.
- [docs/JOURNAL_CONTRIBUTION_SUMMARY.md](docs/JOURNAL_CONTRIBUTION_SUMMARY.md) - Academic paper outlines and research contribution definitions.
- [docs/GLOSSARY.md](docs/GLOSSARY.md) - Definitions of terms and safety risk classes.
- [docs/MANUAL_TESTING_CHECKLIST.md](docs/MANUAL_TESTING_CHECKLIST.md) - User scenario manual testing checklist.
- [docs/KNOWN_ISSUES_AND_RISK_REGISTER.md](docs/KNOWN_ISSUES_AND_RISK_REGISTER.md) - Severity risk register and mitigations map.

## Latest UI/XAI Updates

- XAI image rendering now normalizes both raw base64 strings and full `data:image/png;base64,...` URLs before display.
- Expert View shows Heatmap and Overlay as the primary XAI images; original/model input references are collapsed under Advanced image references.
- XAI images remain session-only React state and are not stored in MongoDB, localStorage, reports, exports, or standard PDFs.
- Mobile `More` opens a feature sheet with shortcuts instead of opening Preferences directly.
- The public landing page now presents the current health-tech feature set with illustrative-only animation and non-diagnostic wording.
- The account dropdown language selector is a contained responsive option-card control for English, বাংলা, and Banglish, avoiding horizontal overflow in desktop and mobile menus.
- The public landing page includes upgraded CSS-only motion, feature showcase sections, product/report/admin preview cards, and clear illustrative labels for mock XAI visuals.
- **Safety and Resilience Layer**: The advanced agentic framework and LLM critic loops are optional and feature-flagged (`AGENTIC_FRAMEWORK_ENABLED` and `CRITIC_REVIEW_ENABLED`). If disabled or failing, the chat endpoint falls back to a deterministic safety validator and standard LangChain shopping executor, preventing system crashes or hung response states.
- **Robust Client Network Handling**: Client-side fetch requests parse responses safely, handle empty/malformed error bodies without throwing raw JSON stack traces, notify users of backend offline status via friendly error cards, and redirect to the login page on auth expiration.
- **Restored Landing Skin-Scan Orb**: Fixed stacking context rules in the public landing page hero component to guarantee the animated CSS face outline and scan line render correctly on page load without layout shifting or text overlap.
