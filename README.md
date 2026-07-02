# SkinAgent AI

SkinAgent AI is a database-backed, non-diagnostic multimodal skincare support system built with a Hono backend, MongoDB/Mongoose persistence, LangChain/OpenAI tooling where configured, and a Next.js client.

Full report-ready documentation is available in:

```text
docs/skinagent-report-pack/
```

## What It Provides

- Chat-based non-diagnostic skincare support.
- Facial image upload with model-estimated visual results.
- PASS/WARNING/FAIL image-quality handling.
- Conservative support for uncertain images.
- Database-grounded product recommendation and comparison.
- Approval-first add-to-cart workflow.
- Report generation, report history, and PDF download.
- Ingredient Notes and local guideline verification scaffold.
- Patient View and Expert/Admin metadata separation.
- Admin dashboard and Agentic Reliability console.
- Internal scripted agentic evaluation and rubric scoring.

SkinAgent AI does not diagnose, prescribe, provide treatment plans, claim cures, or replace a dermatologist or licensed clinician.

## Apps

- `apps/backend`: Hono API on port `9000`.
- `apps/client`: Next.js UI on port `3000` or `3001`.
- `apps/visual-service`: optional FastAPI visual-service scaffold on port `9100`.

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

Client:

```sh
NEXT_PUBLIC_BACKEND_URL=http://localhost:9000
```

Optional local visual service:

```sh
VISUAL_SERVICE_URL=http://localhost:9100
```

## Run

Seed products and start the backend:

```sh
cd apps/backend
bun run seed
bun run dev
```

Start the client:

```sh
cd apps/client
bun run dev
```

Seed admin/research users when needed:

```sh
cd apps/backend
bun run seed:admin
```

Set `ADMIN_PASSWORD` in the backend environment before seeding admin users.

## Key Routes

| Route | Purpose |
| :--- | :--- |
| `/chat` | Main chat, image upload, product cards, reports, cart approvals. |
| `/reports` | Report history panel/page. |
| `/cart` | Cart panel/page. |
| `/ingredient-notes` | Ingredient notes and guideline-supported cautions. |
| `/search` | Global/product search. |
| `/admin` | Admin dashboard. |
| `/admin/agentic` | Agentic Reliability console. |

## Verification

```sh
npx tsc --noEmit -p apps/backend/tsconfig.json
npx tsc --noEmit -p apps/client/tsconfig.json
bun run build
bun run apps/backend/src/scripts/smoke-image-upload.ts
bun run evaluation/agentic/run_agentic_eval.ts
bun run evaluation/agentic/run_rubric_eval.ts
```

## Documentation

- [Report Pack](docs/skinagent-report-pack/README.md) - chaptered project/thesis documentation.
- [Project Atlas](PROJECT_ATLAS.md) - engineering map and source folder guide.
- [Walkthrough](walkthrough.md) - demo walkthrough notes.
- [Safety and Privacy Architecture](docs/SAFETY_AND_PRIVACY_ARCHITECTURE.md) - existing safety reference.
- [Run and Troubleshooting](docs/RUN_AND_TROUBLESHOOTING.md) - setup and issue resolution.

## Safety and Privacy Notes

- Raw image bytes, base64 payloads, browser object URLs, face crops, local image paths, API keys, hidden prompts, chain-of-thought, raw session tokens, and raw LLM payloads should not be exposed or persisted in standard reports/telemetry.
- Generated outputs must use non-diagnostic wording.
- Internal evaluation metrics are scripted reliability results, not clinical validation.
