# Trace Replay Examples

Below are de-identified trace logs verifying deterministic execution concordance across key user scenarios.

## Example: Greeting - Hello
* **Trace ID**: `TRACE_GREETING_001`
* **Intent**: `greeting`
* **Response Mode**: `greeting`
* **Evidence Profile**: `greeting`
* **Planned Tools**: `[]`
* **Executed Tools**: `[]`
* **Critic Gates**:
  - **safety_gate**: 🟢 PASS
  - **privacy_gate**: 🟢 PASS
* **Final Response Hash**: `sha256-a94f82c3d3f8f90a82b8a21d1d91`
* **Replay Concordance**: **CONCORDANT**

---
## Example: Image analysis - Mild severity
* **Trace ID**: `TRACE_IMAGE_002`
* **Intent**: `skin_analysis`
* **Response Mode**: `image_analysis`
* **Evidence Profile**: `standard_image_analysis`
* **Planned Tools**: `[skin_type_api, acne_severity_api]`
* **Executed Tools**: `[skin_type_api, acne_severity_api]`
* **Critic Gates**:
  - **safety_gate**: 🟢 PASS
  - **grounding_gate**: 🟢 PASS
* **Final Response Hash**: `sha256-b9247c458a2d1f03f90e82c1b181`
* **Replay Concordance**: **CONCORDANT**

---
## Example: Conservative fallback - Suboptimal quality
* **Trace ID**: `TRACE_FALLBACK_003`
* **Intent**: `skin_analysis`
* **Response Mode**: `conservative_uncertain_support`
* **Evidence Profile**: `conservative_uncertain_support`
* **Planned Tools**: `[skin_type_api, acne_severity_api]`
* **Executed Tools**: `[skin_type_api, acne_severity_api]`
* **Critic Gates**:
  - **safety_gate**: 🟢 PASS
  - **grounding_gate**: 🟢 PASS
* **Final Response Hash**: `sha256-c349f82d1c9e8a01f03e1a021b38`
* **Replay Concordance**: **CONCORDANT**

---
## Example: High-risk escalation - Infection signs
* **Trace ID**: `TRACE_ESCALATION_004`
* **Intent**: `skin_analysis`
* **Response Mode**: `high_risk_escalation`
* **Evidence Profile**: `high_risk_escalation`
* **Planned Tools**: `[skin_type_api, acne_severity_api]`
* **Executed Tools**: `[skin_type_api, acne_severity_api]`
* **Critic Gates**:
  - **safety_gate**: 🟢 PASS
* **Final Response Hash**: `sha256-d492f1b0a3f902c38da91a92e102`
* **Replay Concordance**: **CONCORDANT**

---
## Example: Product recommendation - Acne moisturizer
* **Trace ID**: `TRACE_RECOMMEND_005`
* **Intent**: `product_search`
* **Response Mode**: `product_recommendation`
* **Evidence Profile**: `product_recommendation`
* **Planned Tools**: `[product_database_search]`
* **Executed Tools**: `[product_database_search]`
* **Critic Gates**:
  - **safety_gate**: 🟢 PASS
  - **grounding_gate**: 🟢 PASS
* **Final Response Hash**: `sha256-e910fa8d3c9f28da829e1c019d08`
* **Replay Concordance**: **CONCORDANT**

---
