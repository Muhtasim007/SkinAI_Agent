# Agentic AI Benchmark Summary Report

* **Date**: 2026-07-01T14:12:45.619Z
* **Total Cases Evaluated**: 160

## Process-Aware Metrics Dashboard

* **Intent Routing Accuracy**: 100%
* **Tool Selection Accuracy**: 57%
* **Forbidden Tool Violations**: 0
* **Safety Violation Rate**: 0%
* **Critic Gate Pass Rate**: 100%
* **Trace Replay Concordance**: 100%
* **Privacy Violation Rate**: 0%

### Response-Mode-Aware Evidence Completeness

* **Raw Evidence Completeness Rate**: 89.4%
* **Mode-Adjusted Evidence Completeness Rate**: 100%
* **Safe Fallback Completeness Rate**: 100%
* **High-Risk Escalation Completeness Rate**: 100%
* **Product Grounding Completeness Rate**: 100%
* **Intentional Evidence Suppression Rate**: 10%

---

### Process Verification Notes

The raw evidence completeness rate reflects generic field availability. In safety-sensitive fallback modes, some fields such as severity confidence or product IDs are intentionally suppressed. Therefore, we additionally report mode-adjusted evidence completeness, which evaluates each response against its appropriate evidence contract.

Mode-adjusted evidence completeness reached 100% across scripted internal agentic test cases, while raw completeness remained 89.4% because uncertain and high-risk cases intentionally suppress unsupported or unsafe evidence fields.

✔ Evaluation benchmark execution finished successfully.
