# SkinAgent Backend

Hono API for SkinAgent AI on port `9000`.

For report-ready architecture, workflows, and safe wording, see:

```text
../../docs/skinagent-report-pack/
```

## Responsibilities

- Auth, sessions, and user-scoped data access.
- SSE chat route and image upload handling.
- Agent orchestration and deterministic guards.
- Product, cart, checkout, order, report, and Ingredient Notes APIs.
- MongoDB/Mongoose persistence.
- Internal evaluation, trace, replay, and admin data endpoints.

## Run

```bash
bun install
bun run seed
bun run dev
```

## Verify

```bash
npx tsc --noEmit -p tsconfig.json
```

The backend supports non-diagnostic skincare support only. It should not expose raw images, base64 payloads, object URLs, face crops, local image paths, API keys, hidden prompts, chain-of-thought, raw session tokens, or raw LLM payloads.
