# Project Atlas - SkinAgent AI

This atlas is the engineering map for the SkinAgent AI repository. For report-ready chapters, diagrams, agent roles, evaluation wording, paper-claim guidance, and screenshot planning, use:

```text
docs/skinagent-report-pack/
```

## System Summary

SkinAgent AI is a non-diagnostic multimodal skincare support prototype. It combines a Next.js client, Hono backend, MongoDB persistence, optional visual-service scaffold, database-grounded product recommendation, report generation, approval-first cart actions, and internal process-aware evaluation.

The system provides model-estimated visual results and evidence-informed product guidance. It does not diagnose, prescribe, provide treatment plans, claim cures, or replace a dermatologist or licensed clinician.

## Source Folder Map

```text
thesis-minimal/
├── apps/
│   ├── backend/
│   │   └── src/
│   │       ├── agent/              # LangChain/OpenAI setup and action policy helpers
│   │       ├── db/                 # Mongo connection helpers
│   │       ├── middleware/         # auth, csrf, rate limit, security, size checks
│   │       ├── models/             # Mongoose schemas
│   │       ├── routes/             # Hono REST/SSE route handlers
│   │       ├── scripts/            # seed, smoke, db utility scripts
│   │       ├── services/           # orchestration, reports, cart, products, privacy
│   │       ├── services/agents/    # process-aware agentic modules and guards
│   │       ├── services/products/  # product context, compare, review summary
│   │       ├── services/rag/       # guideline and similar-case retrieval scaffolds
│   │       ├── services/visual/    # visual pipeline router and quality helpers
│   │       ├── types/              # shared backend domain types
│   │       └── utils/              # internal debug-message helpers
│   ├── client/
│   │   ├── app/                    # Next.js route pages
│   │   ├── components/             # UI components
│   │   ├── hooks/                  # React hooks
│   │   └── lib/                    # API clients, auth, chat merge/dedupe utilities
│   └── visual-service/             # optional FastAPI visual-service scaffold
├── data/guidelines/                # local guideline corpus scaffold
├── docs/                           # existing technical documentation
├── docs/skinagent-report-pack/     # report-ready documentation set
├── evaluation/agentic/             # internal scripted evaluation and rubric tools
├── packages/                       # shared TypeScript/ESLint configuration
└── evaluation/results/             # generated local evaluation artifacts
```

## Backend Route Areas

| Area | Representative files | Purpose |
| :--- | :--- | :--- |
| Auth and account | `routes/auth.ts`, `middleware/auth.ts` | User registration, login, session cookies, roles. |
| Chat and SSE | `routes/chat.ts` | Text chat, image upload, streaming responses, recovery. |
| Reports | `routes/reports.ts`, `services/report-service.ts` | Report history, detail, creation, PDF download. |
| Cart and checkout | `routes/cart.ts`, `routes/agent-actions.ts`, `routes/checkout.ts` | Cart state, pending approvals, sandbox checkout. |
| Products | `routes/products.ts`, `routes/search.ts`, `services/products/` | Product retrieval, search, compare, review summary. |
| Ingredient Notes | `routes/ingredient-notes.ts`, `services/ingredients/` | Ingredient notes and guideline-supported cautions. |
| Agent traces/replay | `routes/agent-traces.ts`, `routes/agent-replay.ts` | Trace inspection and replay support. |
| Admin/evaluation | `routes/admin.ts`, `routes/evaluation.ts` | Admin dashboard and reliability metrics. |
| Privacy/security | `routes/privacy.ts`, middleware | Consent, audit, rate limiting, CSRF/security boundaries. |

## Client Route Areas

| Route | Purpose |
| :--- | :--- |
| `/chat` | Main workspace: chat, image upload, products, reports, cart confirmations. |
| `/reports` and `/reports/[reportId]` | Report history and full report view. |
| `/cart` | Cart panel/page. |
| `/orders` | Order history/tracking. |
| `/ingredient-notes` | Ingredient notes explorer. |
| `/search` | Global/product search. |
| `/admin` | Admin dashboard. |
| `/admin/agentic` | Agentic Reliability console. |
| `/admin/evidence-qa`, `/admin/product-qa`, `/admin/system-health` | Admin quality and system views. |

## Data Model Areas

Primary model categories:

- Identity: `User`, `Session`, `UserConsent`, `UserPreference`.
- Conversation: `Conversation`, `Message`.
- Skincare reports: `SkinReport`, `RecommendationGrounding`.
- Commerce: `Product`, `Category`, `Review`, `Cart`, `PendingAgentAction`, `CheckoutSession`, `Order`.
- Evaluation and telemetry: `AgentRun`, `AgentActionTrace`, `AgentToolCall`, `EvaluationLog`, `AuditLog`.
- Support features: `IngredientEvidence`, `Routine`, `RoutineLog`, `Notification`, `Reminder`, `Feedback`.

## Agentic Architecture Pointers

See [docs/skinagent-report-pack/04_AGENT_ROLES_AND_RESPONSIBILITIES.md](docs/skinagent-report-pack/04_AGENT_ROLES_AND_RESPONSIBILITIES.md) for the canonical agent table.

Short version:

- 1 primary LLM-backed orchestrator.
- Approximately 18-20 supporting deterministic/tool/retrieval/evaluation modules.
- Supporting modules are not all independent LLM agents.

## Evaluation Pointers

Canonical current evaluation summary:

- [Evaluation Results](docs/skinagent-report-pack/12_EVALUATION_RESULTS.md)
- [Process-Aware Agent Evaluation](docs/skinagent-report-pack/06_PROCESS_AWARE_AGENT_EVALUATION.md)
- `evaluation/agentic/run_agentic_eval.ts`
- `evaluation/agentic/run_rubric_eval.ts`

Latest verified local metrics are documented in the report pack. These are internal scripted reliability results, not clinical validation.

## Documentation Relationship

- `README.md`: quick start and top-level project summary.
- `PROJECT_ATLAS.md`: engineering map.
- `walkthrough.md`: demo walkthrough.
- `docs/`: detailed technical reference library.
- `docs/skinagent-report-pack/`: chaptered report/thesis documentation.
