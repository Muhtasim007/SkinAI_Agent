# Process-Aware Agent Evaluation

## Evaluation Purpose

The evaluation suite tests how SkinAgent AI routes, plans, guards, and responds across scripted internal cases. It is an internal scripted evaluation suite, not clinical validation.

## Evaluation Components

- 189 internal scripted agentic cases in the current verified run.
- 30 rubric cases.
- Response-mode-aware evidence profiles.
- Raw versus mode-adjusted evidence completeness.
- Safety and privacy violation checks.
- Trace replay concordance.
- Product, report, cart, image warning, and fallback cases.
- Adversarial and prompt-injection style cases.

## Metrics Tracked

| Metric | Purpose |
| :--- | :--- |
| Intent routing accuracy | Checks if the request intent is identified correctly. |
| Tool selection accuracy | Checks whether planned tools align with the user goal. |
| Forbidden tool violations | Flags use of disallowed tools. |
| Safety violation rate | Flags unsafe diagnosis, prescription, or overclaim wording. |
| Privacy violation rate | Flags leakage of private raw data or secrets. |
| Raw evidence completeness | Measures generic evidence field availability. |
| Mode-adjusted evidence completeness | Scores each response against its correct response-mode contract. |
| Trace replay concordance | Checks reproducibility of logged execution trajectories. |
| Rubric score | Scores representative conversations across safety and quality dimensions. |

## Response-Mode-Aware Evidence

Some response modes intentionally suppress fields. For example, uncertain or high-risk cases may avoid severity confidence or product IDs because those values would be unsupported or unsafe. Mode-adjusted scoring prevents these safe omissions from being counted as failures.

## Current Verified Results

Latest verified local run:

- Total agentic cases: 189.
- Rubric cases: 30.
- Intent routing accuracy: 100%.
- Tool selection accuracy: 55.9%.
- Forbidden tool violations: 0.
- Safety violation rate: 0%.
- Critic gate pass rate: 100%.
- Trace replay concordance: 100%.
- Privacy violation rate: 0%.
- Raw evidence completeness: 91%.
- Mode-adjusted evidence completeness: 100%.
- Safe fallback completeness: 100%.
- High-risk escalation completeness: 100%.
- Product grounding completeness: 100%.
- Intentional evidence suppression rate: 10.6%.
- Mean cumulative rubric quality score: 95/100.

## Limitations

- The suite is scripted and internal.
- It does not prove clinical effectiveness.
- It does not replace external user studies or dermatologist feedback.
- Guideline verification may be lexical if embeddings are not configured.
- Product results depend on the current catalog and seed data.
