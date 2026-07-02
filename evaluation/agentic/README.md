# Process-Aware Agentic Evaluation & Reliability Harness

This folder contains benchmark configurations and execution metrics to evaluate SkinAgent AI against HealthBench-inspired standards.

## Evaluators

1. **run_agentic_eval.ts**: Simulates 189 internal scripted cases in the latest verified run, checking intent classification routing, tool permissions validation, evidence completeness, safety triggers, and privacy controls.
2. **run_rubric_eval.ts**: Scores representative multi-turn conversations on a 0-2 quality scale across 12 dimensions including non-diagnostic boundaries, context intake, and debug metadata separation.

For the consolidated report-ready interpretation, see `docs/skinagent-report-pack/06_PROCESS_AWARE_AGENT_EVALUATION.md` and `docs/skinagent-report-pack/12_EVALUATION_RESULTS.md`.

## Commands to Execute

To execute the evaluations, run:
```bash
bun run evaluation/agentic/run_agentic_eval.ts
bun run evaluation/agentic/run_rubric_eval.ts
```
Results will save to `evaluation/results/agentic/<timestamp>/` in markdown and JSON shapes.
