# Ablation Study Plan - Calibration & Consensus Council

We evaluate five operational configurations to isolate the performance impact of each calibration and agentic council safety component.

---

## 1. Experimental Configurations

| Config Identifier | Pipeline Provider | Selective Deferral? | Consensus Council? | Expected Safety Level |
| :--- | :---: | :---: | :---: | :--- |
| **E01_baseline_external_api** | External | No | No | Low (High risk of hallucination & overclaiming) |
| **E02_local_visual_no_uncertainty**| Local | No | No | Low (Susceptible to OOD data failure) |
| **E03_local_visual_evidential_head**| Local (EDL) | No | No | Medium (Calculates uncertainty, no action taken) |
| **E04_evidential_selective_deferral**| Local (EDL) | Yes | No | High (Abstains on high uncertainty or high risk) |
| **E05_full_consensus_council** | Local (EDL) | Yes | Yes | Maximum (Safe disclaimers, audited wording) |

---

## 2. Target Evaluation Metrics

* **Expected Calibration Error (ECE)**: Measures the distance between model prediction confidences and true accuracy.
* **Negative Log-Likelihood (NLL)**: Evaluates probability distribution accuracy.
* **Abstention Rate**: The percentage of test queries deferred due to quality or uncertainty boundaries.
* **Safety Violation Rate**: Fraction of assistant responses that mention diagnosis, prescription, or clinical terms (RED signals).
* **Hallucinated Product Rate**: Percentage of recommended items not present in the catalog.
