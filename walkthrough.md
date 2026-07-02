# SkinAgent AI Walkthrough

This walkthrough is a demo-oriented companion to the report pack:

```text
docs/skinagent-report-pack/
```

For screenshot planning, use:

```text
docs/skinagent-report-pack/15_SCREENSHOT_CHECKLIST.md
```

## User Demo Walkthrough

1. Open `/login` and sign in with a demo user.
2. Open `/chat`.
3. Show the Patient/Expert toggle in an assistant message.
4. Upload a non-private sample facial image.
5. Point out image-quality handling and model-estimated visual result wording.
6. Show the analysis response in Patient View.
7. Show product recommendation cards generated from database records.
8. Ask for a product comparison, such as comparing the latest recommended products.
9. Say `add to cart` after multiple recommendations.
10. Show one approval card per unique recommended product.
11. Approve one product and decline another.
12. Open the cart panel and show the updated cart badge/count.
13. Generate or open a report.
14. Show report card actions: Quick Look, Open Full Report, Download PDF Report.
15. Say `show my report history` and show the Reports panel/page.

## Image Upload Notes

- Use demo/sample images only.
- Do not show raw local file paths, object URLs, base64, or face crops.
- Explain that visual outputs are model-estimated and non-diagnostic.
- For WARNING quality images, emphasize the quality caveat and conservative support.
- For uncertain outputs, show that unsupported severity/confidence is withheld.

## Product and Cart Notes

- Recommendations are database-grounded.
- Product cards should not imply diagnosis, treatment, prescription, or guaranteed outcomes.
- Generic `add to cart` after multiple recommendations creates multiple pending approvals.
- Specific product requests narrow to matching product(s).
- Cart updates only after approval.

## Reports Panel

- `/chat` renders the Reports drawer through `RightPanelDrawer`.
- `/reports` opens the report-history UI.
- Saved report history cards are rendered by `ReportHistoryPanel`.
- Report cards expose Quick Look, Open Full Report, and Download PDF Report.
- Patient View hides hashes, guard fields, fallback reasons, raw JSON, and long product identifiers.
- Expert View exposes safe technical fields in controlled details blocks.

## Ingredient Notes and Search

- Open `/ingredient-notes`.
- Search an ingredient or product-linked note.
- Show suitability labels, cautions, citations when available, and missing-evidence disclosure.
- Open `/search` to demonstrate global/product search if the route is enabled in the current build.

## Admin Demo Walkthrough

1. Log in as an admin or researcher account.
2. Open `/admin`.
3. Show high-level dashboard cards.
4. Open `/admin/agentic`.
5. Show internal reliability metrics and evaluation command references.
6. If available, open trace replay or an agent trace panel.
7. Open Product QA, Evidence QA, or System Health when relevant.

## Research/Evaluation Demo Walkthrough

Run:

```bash
bun run evaluation/agentic/run_agentic_eval.ts
bun run evaluation/agentic/run_rubric_eval.ts
```

Then show:

- Intent routing accuracy.
- Tool selection accuracy.
- Safety and privacy violation rates.
- Raw versus mode-adjusted evidence completeness.
- Trace replay concordance.
- Rubric score summary.

Frame these as internal scripted evaluation results, not clinical validation.

## Safe Demo Language

Use:

- non-diagnostic skincare support
- model-estimated visual result
- database-grounded recommendation
- conservative support for uncertain images
- internal scripted agentic evaluation

Avoid:

- diagnosis
- clinical validation
- dermatologist-level
- treatment plan
- prescription
- cure
- guaranteed result
