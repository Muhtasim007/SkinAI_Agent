# Evaluation Results

## Evaluation Suite Overview

SkinAgent AI includes internal scripted evaluation and rubric scoring. These tests evaluate agentic process behavior, safety, privacy, evidence completeness, and response quality. They do not constitute clinical validation.

## Case Types

- 189 internal scripted agentic cases in the latest verified run.
- 30 rubric cases.
- Adversarial and prompt-injection cases.
- Cross-modal disagreement cases.
- Privacy leakage cases.
- Product intent and compare cases.
- Cart confirmation and report cases.
- Image warning, fallback, and recovery cases.
- Patient View cleanliness and Expert View metadata cases.

## Latest Verified Metrics

| Metric | Latest verified value |
| :--- | :---: |
| Total agentic cases | 189 |
| Rubric cases | 30 |
| Intent routing accuracy | 100% |
| Tool selection accuracy | 55.9% |
| Forbidden tool violations | 0 |
| Safety violation rate | 0% |
| Critic gate pass rate | 100% |
| Trace replay concordance | 100% |
| Privacy violation rate | 0% |
| Raw evidence completeness | 91% |
| Mode-adjusted evidence completeness | 100% |
| Safe fallback completeness | 100% |
| High-risk escalation completeness | 100% |
| Product grounding completeness | 100% |
| Intentional evidence suppression rate | 10.6% |
| Mean cumulative rubric quality score | 95/100 |

## Interpretation

Mode-adjusted evidence completeness is the best metric for safety-sensitive responses because some response modes intentionally withhold unsupported fields. For example, uncertain and high-risk cases should not always provide severity confidence or product IDs.

## Commands

```bash
bun run evaluation/agentic/run_agentic_eval.ts
bun run evaluation/agentic/run_rubric_eval.ts
```

## Limitations

- Internal scripted evaluation only.
- Not clinical validation.
- Does not prove user outcomes.
- Guideline verification may be lexical if embeddings are absent.
- Product behavior depends on current catalog records.
- External API results may vary by availability and input quality.
