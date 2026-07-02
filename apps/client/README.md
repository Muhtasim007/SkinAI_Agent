# SkinAgent Client

Next.js UI for SkinAgent AI on port `3000` or `3001`.

For report-ready UX documentation and screenshot planning, see:

```text
../../docs/skinagent-report-pack/
```

## Main Routes

- `/chat` - chat workspace, image upload, products, reports, cart confirmations.
- `/reports` - report history.
- `/cart` - cart panel/page.
- `/ingredient-notes` - ingredient notes explorer.
- `/search` - global/product search.
- `/admin` - admin dashboard.
- `/admin/agentic` - Agentic Reliability console.

## Run

```bash
bun install
bun run dev
```

## Verify

```bash
npx tsc --noEmit -p tsconfig.json
```

The client separates Patient View from Expert/Admin metadata and should keep user-facing wording non-diagnostic and evidence-bounded.
