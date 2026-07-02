# Paper Claims Guide

## Allowed Claims

The following claims are acceptable when supported by project artifacts and current evaluation outputs:

- The system provides non-diagnostic skincare support.
- The system uses one primary LLM-backed orchestrator supported by deterministic specialist agents and verification guards.
- The system uses response-mode-aware evidence completeness checks.
- The system supports trace replay for process-level reliability analysis.
- The system uses database-grounded product recommendation.
- The system uses an approval-first cart workflow.
- Across an internal scripted agentic evaluation suite, the system achieved 100% mode-adjusted evidence completeness and 0% safety/privacy violation rate in the latest verified run.
- The system includes a local guideline verification scaffold.

## Disallowed Claims

Do not claim:

- The system diagnoses acne.
- The system is clinically validated.
- The system is dermatologist-level.
- The system provides treatment plans.
- The system prescribes products or medication.
- The system guarantees improvement.
- The system is SOTA without external benchmark evidence.
- The system replaces a dermatologist or licensed clinician.

## Preferred Wording

Use:

- model-estimated visual result
- non-diagnostic support
- conservative support for uncertain images
- database-grounded recommendation
- evidence-informed product guidance
- internal scripted evaluation
- process-aware reliability testing

Avoid:

- diagnosis
- clinical diagnosis
- prescription
- cure
- doctor-grade
- dermatologist-level
- clinically validated
- guaranteed result

## Results Wording Template

Use this style:

```text
In an internal scripted agentic evaluation suite of 189 cases, SkinAgent AI achieved 100% intent routing accuracy, 100% mode-adjusted evidence completeness, 0% safety violation rate, 0% privacy violation rate, and 100% trace replay concordance. These results indicate internal process reliability under scripted test conditions and do not constitute clinical validation.
```
