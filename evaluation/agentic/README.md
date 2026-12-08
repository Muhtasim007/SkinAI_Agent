# Process-Aware Agentic Evaluation & Reliability Harness

This folder contains benchmark configurations and execution metrics to evaluate SkinAgent AI against HealthBench-inspired standards.

## Evaluators

1. **run_agentic_eval.ts**: Runs an internal scripted fixture suite (189 cases in the latest recorded run), checking intent classification routing, tool permissions validation, evidence completeness, safety triggers, and privacy controls. Any reported agreement or rate is specific to these author-defined cases and labels; it is not general security accuracy or independent validation.
2. **run_rubric_eval.ts**: Scores representative multi-turn conversations on a 0-2 quality scale across 12 dimensions including non-diagnostic boundaries, context intake, and debug metadata separation.

For the consolidated report-ready interpretation, see `docs/skinagent-report-pack/06_PROCESS_AWARE_AGENT_EVALUATION.md` and `docs/skinagent-report-pack/12_EVALUATION_RESULTS.md`.

## Commands to Execute

To execute the evaluations, run:
```bash
bun run evaluation/agentic/run_agentic_eval.ts
bun run evaluation/agentic/run_rubric_eval.ts
```
Results will save to `evaluation/results/agentic/<timestamp>/` in markdown and JSON shapes.

## Action-release regression

With the backend database and catalog available, run:

```bash
bun run evaluation/agentic/cart_add_recommendations_smoke.ts
```

This includes concurrent approval attempts for one pending cart action and a staged-quote mismatch; it checks that only one cart addition occurs and that a changed quote cannot mutate the cart. A cart addition is an application state change, not checkout, payment, or a completed external transaction. The test uses an internal disposable account and is not an independent or cross-provider benchmark.

## Research-result terminology

The source-pinned manuscript and its separate research supplement are documented under `research/ebre/`. Do not conflate its historical 178 fixtures with this 189-case harness. The manuscript's C* and D names refer to two controller configurations in that historical study; they do not imply independent model/provider systems. Its `10/40` workflow dispositions are not a 25% task-success rate. Five killed mutants among six valid mutants is an 83.33% mutation-kill rate, not comprehensive security validation. See [the response to the methodological review](../../research/ebre/REVIEWER_RESPONSE.md) for the corresponding limitations and definitions.
