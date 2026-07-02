# Agentic AI Contribution

> Consolidated report-ready version: [docs/skinagent-report-pack/05_AGENTIC_AI_CONTRIBUTION.md](skinagent-report-pack/05_AGENTIC_AI_CONTRIBUTION.md). Use the report pack for current thesis/paper wording and safe claims.

SkinAgent AI implements a process-aware, tool-verified, evidence-grounded, trace-replayable multi-agent workflow for non-diagnostic skincare support.

## Core Agent Roles

1. **Planner**: Creates structured step-by-step tool execution sequences based on query intents.
2. **Tool Verifier**: Deterministically guards input/output schemas, permission constraints, and privacy boundaries.
3. **Evidence Completeness Guard**: Confirms critical visual and product parameters exist before final output rendering using response-mode-specific profiles (e.g. standard analysis, conservative fallback, high-risk escalation).
4. **Cross-Modal Disagreement Detector**: Evaluates text queries vs visual outcomes for discrepancies.
5. **Deterministic Critic Gates**: Inspects final drafts for safety compliance, word bans, and visibility rules.

---

### Where to Find New Agentic Features in the App

1. **Agentic Reliability Dashboard**: Located in the Admin Portal quick-link or directly via `/admin/agentic`. Shows live metrics for intent accuracy, tool selection, and raw vs mode completeness.
2. **Feature Discovery Console**: Integrated inside the `/admin/agentic` view, showing the status, backend path, visibility boundaries, and implementation details of all 12 agentic scaffolds.
3. **Trace Replay Endpoint**: Accessible via the HTTP GET API `GET /api/agent-replay/:traceId` to verify concordance percentages of logged trajectories.
4. **Ingredient Notes Explorer**: Repaired in the `More → Ingredient Notes` grid link (which now routes to `/ingredient-notes`). Allows users to search and read suitability, cautions, and evidence level summaries.
5. **Guideline-Citation matches**: Embedded within the `/ingredient-notes` page and the Expert view product recommendation badges, citing matching textbook paragraph IDs loaded from local guideline corpuses.
