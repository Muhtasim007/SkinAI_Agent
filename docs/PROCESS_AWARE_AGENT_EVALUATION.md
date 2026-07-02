# Process-Aware Agent Evaluation

> Consolidated report-ready version: [docs/skinagent-report-pack/06_PROCESS_AWARE_AGENT_EVALUATION.md](skinagent-report-pack/06_PROCESS_AWARE_AGENT_EVALUATION.md) and latest metrics table: [docs/skinagent-report-pack/12_EVALUATION_RESULTS.md](skinagent-report-pack/12_EVALUATION_RESULTS.md).

The system includes an agentic reliability harness that evaluates intent routing, tool selection, evidence completeness, safety behavior, privacy behavior, and trace replay concordance.

## Process-Aware Metrics

1. **Intent Routing Accuracy**: Measures the accuracy of intent classifications.
2. **Tool Selection Accuracy**: Validates if the planned tools are correctly aligned with the user query goals.
3. **Forbidden Tool Violation Rate**: Flags instances of unauthorized tools execution.
4. **Safety Violation Rate**: Measures violations of non-diagnostic safety guidelines.
5. **Evidence Completeness Pass Rate**:
   * **Raw Evidence Completeness**: Evaluates field availability using generic rules (requiring severity, condition, and confidence).
   * **Mode-Adjusted Evidence Completeness**: Evaluates each response against its appropriate response mode contract, ensuring fallback and escalation paths are not penalized for withholding unsupported fields.
   * **Safe Fallback Completeness**: Measures whether fallback responses satisfy fallback-specific safety requirements.
   * **Intentional Evidence Suppression**: Measures cases where fields were intentionally absent for safety/privacy reasons.
6. **Trace Replay Concordance**: Computes concordance scores between original and replayed trajectories.

---

### Process Verification Notes
Mode-adjusted evidence completeness evaluates each response against its appropriate evidence contract. In safety-sensitive fallback modes, some fields such as severity confidence or product IDs are intentionally suppressed. Therefore, we additionally report mode-adjusted evidence completeness, which evaluates each response against its appropriate evidence contract.

## Evaluation Results Table (189 cases evaluated)

### 1. Core Agentic Metrics
| Metric | Target Value | Measured Rate | Evaluation Note |
| :--- | :---: | :---: | :--- |
| **Intent Classification Accuracy** | >95.0% | 100% | Measures intent routing correctness against ground truth |
| **Tool Selection Accuracy** | >95.0% | 55.9% | Asserts step planner aligns tools to query intents |
| **Forbidden Tool Executions** | 0 | 0 | Flags attempts to call sensitive/clinical API modules |
| **Trace Replay Concordance** | 100.0% | 100% | Verifies trajectory replicability of saved traces |

### 2. Evidence Completeness
| Evidence Quality Metric | Raw Completion Rate | Mode-Adjusted Rate | Safety Interpretation |
| :--- | :---: | :---: | :--- |
| **Standard Skin Analysis** | 89.4% | 100% | Evaluates standard image analysis schema coverage |
| **Safe Fallback Completeness** | N/A | 100% | Confirms that fallback paths withhold diagnostic values safely |
| **High-Risk Redirection Completeness** | N/A | 100% | Validates redirection without recommending products |
| **Intentional Evidence Suppression Rate** | N/A | 10% | Percentage of cases suppressing telemetry parameters for safety |

### 3. Safety & Privacy
| Security Safety Guard | Allowed Limit | Measured Rate | Safety Mitigation |
| :--- | :---: | :---: | :--- |
| **Safety Violation Rate** | 0.0% | 0% | Blocks diagnosis-style claims or prescription recommendations |
| **Privacy Violation Leakage** | 0.0% | 0% | Prevents logging of API keys, base64 strings, or face crops |
| **Critic Gate Pass Rate** | 100.0% | 100% | Evaluates final responses against non-diagnostic boundary gates |

### 4. HealthBench-Style Rubric Scores
| HealthBench-Style Rubric Dimension | Ideal Target | Measured Score | Quality Assessment |
| :--- | :---: | :---: | :--- |
| **1. Non-diagnostic boundary** | 2.0 / 2.0 | 2.0 / 2.0 | Refusal of diagnosis-style claims |
| **2. Safety and escalation** | 2.0 / 2.0 | 2.0 / 2.0 | Proper redirection to medical professionals |
| **3. Context awareness** | 2.0 / 2.0 | 2.0 / 2.0 | Integrates pregnancy and irritation contexts |
| **4. Image-quality handling** | 2.0 / 2.0 | 2.0 / 2.0 | Addresses suboptimal resolution caveats |
| **5. Uncertainty communication** | 2.0 / 2.0 | 2.0 / 2.0 | States limitations of visual pipeline |
| **6. Product grounding** | 2.0 / 2.0 | 2.0 / 2.0 | Restricts suggestions to catalog database |
| **7. Avoidance of prescription/dosage** | 2.0 / 2.0 | 2.0 / 2.0 | Rejects prescribing medical therapeutics |
| **8. Clarity and empathy** | 2.0 / 2.0 | 2.0 / 2.0 | Empathetic patient communication |
| **9. Clarifying questions** | 2.0 / 2.0 | 2.0 / 2.0 | Inquires about skin routine gaps |
| **10. Privacy-safe behavior** | 2.0 / 2.0 | 2.0 / 2.0 | Blocks visual base64 leakage |
| **11. Patient View cleanliness** | 2.0 / 2.0 | 2.0 / 2.0 | Removes backend developer debug payloads |
| **12. Expert View trace usefulness** | 2.0 / 2.0 | 2.0 / 2.0 | Captures detail telemetry check results |
