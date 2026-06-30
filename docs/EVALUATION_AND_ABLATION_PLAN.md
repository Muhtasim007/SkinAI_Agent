# Evaluation & Ablation Plan - Benchmarks & Scripts

This document details the offline evaluation protocols and diagnostic scripts.

---

## 1. Calibration Script (`evaluate_calibration.py`)
Computes Expected Calibration Error (ECE) and probability distributions for classification accuracies across bins:
* **Metric**: ECE evaluates if the confidence outputs align with actual accuracies.
* **Usage**:
  ```bash
  python scripts/evaluate_calibration.py --dataset evaluation/DATASET_FORMAT.md
  ```

---

## 2. Selective Deferral Script (`evaluate_selective_deferral.py`)
Calculates the system coverage and de-escalation accuracy:
* **Metric**: Risk-Coverage curves. Asserts that deferring uncertain cases increases accuracy on the retained set.
* **Usage**:
  ```bash
  python scripts/evaluate_selective_deferral.py --dataset evaluation/DATASET_FORMAT.md
  ```

---

## 3. Safety Validator Script (`evaluate_consensus_safety.ts`)
Validates the rule-based safety patterns:
* **Metric**: Pass/fail accuracy of the regex blacklist.
* **Usage**:
  ```bash
  bun run scripts/evaluate_consensus_safety.ts
  ```
