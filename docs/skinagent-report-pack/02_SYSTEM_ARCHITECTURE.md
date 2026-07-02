# System Architecture

## High-Level Architecture

```text
Next.js Client UI
        |
        v
Hono Backend API
        |
        v
Agent Orchestrator
        |
        v
Tool Registry / Services / Guards
        |
        v
MongoDB / External Skin APIs / Optional Visual Service / Local Guideline Corpus
```

## Frontend Architecture

The client is a Next.js application centered on the chat workspace.

Key areas:

- Chat workspace: `apps/client/app/chat/page.tsx`.
- Message rendering: `MessageBubble`, `StreamingAssistantBubble`, `ChatWorkspace`.
- Image upload and quality UI: `ChatComposer`, `ImageUploadCard`, `CaptureGuidanceCard`, camera components.
- Patient/Expert toggle: controls clean response view versus safe metadata panels.
- Product cards and routine builder: product recommendation grid, evidence drawer, routine card.
- Cart confirmation cards: approval/decline cards for pending cart actions.
- Report cards and report history: report preview, quick look, full report, PDF button.
- Ingredient Notes: `/ingredient-notes` route and supporting components.
- Global Search: `/search` route and command/search components.
- Admin Dashboard: `/admin` and specialized admin pages.
- Agentic Reliability Console: `/admin/agentic`.

## Backend Architecture

The backend is a Hono API on port `9000` with MongoDB/Mongoose persistence.

Core route groups:

- Auth routes: registration, login, session, profile, admin roles.
- Chat route: SSE chat, image upload, intent shortcuts, orchestrator calls, recovery.
- Report routes: report creation, history, detail, PDF export.
- Cart and checkout routes: cart items, pending approvals, sandbox checkout, orders.
- Product routes: product search, product comparison, evidence.
- Ingredient Notes route: local ingredient support and guideline citation scaffold.
- Global search route: authenticated product/report/navigation search.
- Agent replay and traces routes: trace inspection and replay.
- Admin routes: users, reports, products, audit logs, reliability metrics.

Core service areas:

- `agent-orchestrator.ts`: primary orchestration path.
- `services/agents/`: planning, reflection, evidence completeness, critic gates, tool-use verification, trace replay.
- `services/products/`: product context resolution, comparison, review summary.
- `services/rag/`: local guideline corpus, retriever, verifier, similar-case scaffold.
- `report-service.ts` and `pdf-report-service.ts`: report and PDF generation.
- `cart-service.ts`, `pending-agent-action-service.ts`, `cart-recommendation-context.ts`: cart and approval flow.

## Data Layer

Primary MongoDB models:

- Users, sessions, user preferences, user consent.
- Conversations and messages.
- Skin reports and recommendation grounding records.
- Products, categories, reviews, ingredient evidence.
- Carts, pending agent actions, checkout sessions, orders.
- Agent traces, tool calls, agent runs, evaluation logs.
- Audit logs, notifications, reminders, routine logs.

## External and Optional Services

- Skin type API.
- Skin condition API.
- Acne severity API/service.
- Optional local visual service on port `9100`.
- Optional LLM provider when configured.
- Local guideline corpus under `data/guidelines`.

## Runtime Ports

| Service | Default port |
| :--- | :--- |
| Client | `3000` or `3001` |
| Backend | `9000` |
| Optional visual service | `9100` |

## Architecture Notes

The system keeps raw image data session-scoped and avoids storing base64, object URLs, face crops, local paths, heatmaps, raw LLM payloads, hidden prompts, and session tokens in reports or standard telemetry.
