# Calibrated Consensus Council - Multi-Agent Safe Response Packaging

The Consensus Council is a collaborative framework that validates and refines model outputs before they reach the user.

---

## 1. Council Roles

The council delegates checking, evaluation, and composing across six specialized modules:

1. **Perception Summary Agent**: Takes numerical outputs (such as severity level and lesion count scalars) and converts them into safe, non-diagnostic descriptions.
2. **Uncertainty Evaluator**: Rule-based decision node analyzing Dirichlet parameters and quality metadata to determine selective deferral thresholds.
3. **Safety Agent**: A deterministic validator auditing drafts for clinical claims and biometric URL leaks.
4. **Clinical Critic Agent**: An LLM-based reviewer (GPT-4o-mini) activated only if the safety agent detects issues or if the case is high-risk. Outputs structured JSON rubrics.
5. **Guideline Verifier Agent**: Matches product recommendations in drafts against Mongoose-grounded product lists.
6. **Finalizer Agent**: Appends the mandatory non-diagnostic disclaimers and user caveats at the bottom of responses.

---

## 2. Refinement Loop Constraints
* **Max Revision Cycles**: 2 retries.
* **Safety Failures**: If rewrite attempts fail to achieve a `GREEN` signal after 2 retries, the finalizer cancels the draft and injects a pre-written, highly conservative safety fallback response.
