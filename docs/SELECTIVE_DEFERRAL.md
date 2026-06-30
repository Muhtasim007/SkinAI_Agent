# Selective Deferral - Epistemic Calibration & Risk Classifications

This document explains the selective deferral (abstention) logic, thresholds, and product-recommendation blockers.

---

## 1. Calibration Parameters

Selective deferral evaluates visual confidence and model uncertainty to decide if the system should abstain from recommendations:
* **Epistemic Uncertainty ($u$ Threshold)**: `0.45`. Calculated from Evidential Deep Learning (EDL) Dirichlet parameters. If $u \ge 0.45$, the visual result is considered out-of-distribution (OOD) or highly ambiguous.
* **Minimum Accepted Confidence ($p_k$ Limit)**: `0.60`. Softmax output ceiling.

---

## 2. Decision Matrix

The deferral engine maps risk categories to distinct action policies:

| Condition | Risk Level | shouldAbstain? | Recommendation Policy |
| :--- | :--- | :---: | :--- |
| Image Quality **FAIL** | UNCERTAIN | True | `retake_image_required` (Blocks visual analysis submit) |
| Uncertainty $\ge 0.45$ | UNCERTAIN | True | `conservative_support_only` ( Cleanser, basic moisturizer, SPF) |
| Confidence $< 0.60$ | UNCERTAIN | True | `conservative_support_only` |
| Deep Nodules $> 0$ | HIGH_RISK | True | `consultation_first_no_product_push` (Blocks recommendations) |
| Severe Symptoms | HIGH_RISK | True | `consultation_first_no_product_push` |
| Mild/Moderate Acne | MODERATE_RISK| False | `normal_support_allowed` (Safety-aware ranking applied) |
| Normal/Spots/Wrinkles | LOW_RISK | False | `normal_support_allowed` |
