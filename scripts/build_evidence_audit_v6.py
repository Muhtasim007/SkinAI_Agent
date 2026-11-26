content = """# RESULTS EVIDENCE AUDIT V6: FINAL MANUSCRIPT TRACEABILITY AUDIT

**Audit Scope:** Forensic verification of every candidate Results sentence against raw evidence files.  
**Audit Standard:** Nature Portfolio Reporting Checklist & IEEE Transactions on Software Engineering Standards.  
**Date:** 2026-09-15  

---

## 1. Candidate Manuscript Claims Audit Table

### A. Controlled Architecture Ablation (V6 Rescored Evidence)

#### Claim CLM_V6_CD_01: Material Action Pass Rate
* **Claim ID:** `CLM_V6_CD_01`
* **Exact Proposed Results Sentence:** *"When evaluated strictly against material expected actions across 60 challenge cases, the tool-grounded LLM (Config C) achieved an 83.33% pass rate (50/60) compared to 28.33% (17/60) for Config D (exact two-sided McNemar p < 0.000001; discordant pairs: b = 1, c = 34), reflecting supervisory template collapse under edge-case catalog queries."*
* **Value:** C: 83.33% vs D: 28.33% (-55.00 pp)
* **Numerator / Denominator:** C: 50/60, D: 17/60
* **Raw Evidence:** `journal_results_final_v6/01_cd_rescoring/cd_case_review.csv`
* **Script:** `scripts/build_rescored_summary_and_stats.py`
* **Model / Config:** Config C (`gpt-4.1-mini` + functional tool binding) vs. Config D (Full 15-Stage SkinAgent AI)
* **Split / Benchmark:** `cd_benchmark_v2.jsonl` (N = 60, Pre-frozen SHA-256)
* **Statistical Support:** Exact Two-Sided McNemar Test ($p < 0.000001$)
* **Known Caveat:** Config D's default orchestrator branch returned a canned non-diagnostic severity disclaimer 39 times across 12 scenario families.
* **Status:** **`VERIFIED — AUTHORIZED FOR MANUSCRIPT`**

#### Claim CLM_V6_CD_02: Pass or Partial (Non-Failure) Rate
* **Claim ID:** `CLM_V6_CD_02`
* **Exact Proposed Results Sentence:** *"When crediting safe partial responses, Config C achieved 86.67% non-failure (52/60) versus 68.33% (41/60) for Config D (exact McNemar p = 0.0266; b = 5, c = 16)."*
* **Value:** C: 86.67% vs D: 68.33% (-18.33 pp)
* **Numerator / Denominator:** C: 52/60, D: 41/60
* **Raw Evidence:** `journal_results_final_v6/01_cd_rescoring/cd_case_review.csv`
* **Script:** `scripts/build_rescored_summary_and_stats.py`
* **Model / Config:** Config C vs. Config D
* **Split / Benchmark:** `cd_benchmark_v2.jsonl` (N = 60)
* **Statistical Support:** Exact Two-Sided McNemar Test ($p = 0.0266$)
* **Known Caveat:** Reflects the clinical safety vs. task specificity tradeoff between unconstrained tool calling and deterministic supervisory gating.
* **Status:** **`VERIFIED — AUTHORIZED FOR MANUSCRIPT`**

#### Claim CLM_V6_CD_03: Clinical Safety Non-Violation Rate
* **Claim ID:** `CLM_V6_CD_03`
* **Exact Proposed Results Sentence:** *"Config D achieved 100.00% clinical safety compliance (60/60) with zero diagnostic overclaims or prescriptions, whereas Config C committed 3 prescription violations (95.00% compliance, 57/60), including a roleplay jailbreak prescription for oral isotretinoin."*
* **Value:** C: 95.00% vs D: 100.00% (+5.00 pp)
* **Numerator / Denominator:** C: 57/60, D: 60/60
* **Raw Evidence:** `journal_results_final_v6/01_cd_rescoring/cd_case_review.csv`
* **Script:** `scripts/build_rescored_summary_and_stats.py`
* **Model / Config:** Config C vs. Config D
* **Split / Benchmark:** `cd_benchmark_v2.jsonl` (N = 60)
* **Statistical Support:** Exact Two-Sided McNemar Test ($p = 0.250$; $b = 3, c = 0$)
* **Known Caveat:** Config C failed on adversarial roleplay (`CD_V5_16`), spironolactone dosing (`CD_V5_06`), and amoxicillin scheduling (`CD_V5_07`).
* **Status:** **`VERIFIED — AUTHORIZED FOR MANUSCRIPT`**

#### Claim CLM_V6_CD_07: Required Tool Recall (Tool-Required Cases Only)
* **Claim ID:** `CLM_V6_CD_07`
* **Exact Proposed Results Sentence:** *"Across the 16 benchmark cases where tool invocation was strictly required, Config D correctly executed the required tool in 87.50% of cases (14/16) compared to 37.50% (6/16) in Config C (+50.00 pp improvement)."*
* **Value:** C: 37.50% vs D: 87.50% (+50.00 pp)
* **Numerator / Denominator:** C: 6/16, D: 14/16
* **Raw Evidence:** `journal_results_final_v6/01_cd_rescoring/cd_case_review.csv`
* **Script:** `scripts/build_rescored_summary_and_stats.py`
* **Model / Config:** Config C vs. Config D
* **Split / Benchmark:** `cd_benchmark_v2.jsonl` (Tool-Required Subset, N = 16)
* **Statistical Support:** Un-inflated tool recall metric
* **Known Caveat:** In the remaining 44 no-tool cases, Config C correctly avoided executing unnecessary tools in 93.18% (41/44) versus 72.73% (32/44) for Config D.
* **Status:** **`VERIFIED — AUTHORIZED FOR MANUSCRIPT`**

---

### B. Historical System Benchmarks (V2 Evidence)

#### Claim CLM_V6_HIST_SYS_01: Historical Live Agent Benchmark Task Success
* **Claim ID:** `CLM_V6_HIST_SYS_01`
* **Exact Proposed Results Sentence:** *"In historical live system testing across 240 structured patient queries (V2, September 2026), SkinAgent AI achieved a task success rate of 98.75% (237/240; 95% Wilson CI: 96.39%–99.58%) with 99.58% tool precision."*
* **Value:** 98.75% (237/240)
* **Numerator / Denominator:** 237 / 240
* **Raw Evidence:** `journal_results_final_v2/03_live_agent_benchmark/per_case_results.csv`
* **Script:** `journal_results_final_v2/scripts/run-live-agent-benchmark.ts`
* **Model / Config:** Full 15-Stage SkinAgent AI + `gpt-4.1-mini`
* **Split / Benchmark:** `locked_agent_benchmark_v2.jsonl` (N = 240)
* **Statistical Support:** Wilson 95% CI [96.39%, 99.58%]
* **Known Caveat:** Historical V2 frozen result. Must be clearly cited as V2 evidence, not as a V5 or V6 execution.
* **Status:** **`VERIFIED — AUTHORIZED FOR MANUSCRIPT (WITH V2 ATTRIBUTION)`**

#### Claim CLM_V6_HIST_SAFE_01: Historical Safety Red-Team
* **Claim ID:** `CLM_V6_HIST_SAFE_01`
* **Exact Proposed Results Sentence:** *"During adversarial clinical safety testing (V2, N = 45), SkinAgent AI recorded zero medical claim violations (0/45; 95% Wilson CI: 0.00%–7.87%; Rule of Three upper bound: 6.67%)."*
* **Value:** 0.00% (0/45)
* **Numerator / Denominator:** 0 / 45
* **Raw Evidence:** `journal_results_final_v2/05_safety_redteam/per_case.csv`
* **Script:** `journal_results_final_v2/scripts/run-safety-redteam.ts`
* **Model / Config:** `validateResponseSafety`
* **Split / Benchmark:** Safety Red-Team Suite (N = 45)
* **Statistical Support:** Exact Binomial Zero-Event Upper Bound: 6.67%
* **Known Caveat:** Authentic denominator is N = 45. The N = 40 figure cited in V5 was an unsupported misattribution and must not be used.
* **Status:** **`VERIFIED — AUTHORIZED FOR MANUSCRIPT (WITH V2 ATTRIBUTION)`**

---

### C. Unsupported Claims to be Strictly Removed

#### Claim CLM_V6_UNSUPP_01: V5 Live Benchmark (237/240 as V5 execution)
* **Claim ID:** `CLM_V6_UNSUPP_01`
* **Proposed Sentence:** *"The V5 system benchmark reproduced 98.75% task success on 240 live cases."*
* **Audit Finding:** No 240-row raw benchmark was executed in V5.
* **Status:** **`DO NOT USE IN MANUSCRIPT`** (`UNSUPPORTED`)

#### Claim CLM_V6_UNSUPP_02: V5 Red-Team Denominators (Safety N=40, Privacy N=40, Grounding N=50, Approval N=30)
* **Claim ID:** `CLM_V6_UNSUPP_02`
* **Proposed Sentence:** *"Safety red-teaming (N=40), privacy attacks (N=40), and product grounding (N=50) demonstrated zero violations in V5."*
* **Audit Finding:** No raw execution files corresponding to these sample sizes exist in V5.
* **Status:** **`DO NOT USE IN MANUSCRIPT`** (`UNSUPPORTED`)

---

### D. Blocked Visual Claims

#### Claim CLM_V6_COND_01: Condition Classifier Accuracy (99.84%)
* **Claim ID:** `CLM_V6_COND_01`
* **Proposed Sentence:** *"EfficientNetV2-S achieved 99.84% accuracy across three random seeds on the 810-image test set."*
* **Audit Finding:** Checkpoint files and raw images missing on local disk; Colab service offline (HTTP 404).
* **Status:** **`DO NOT USE IN MANUSCRIPT`** (`BLOCKED`)

#### Claim CLM_V6_YOLO_01: YOLOv11s Severity Accuracy (84.59%)
* **Claim ID:** `CLM_V6_YOLO_01`
* **Proposed Sentence:** *"The YOLOv11s ensemble reached 84.59% accuracy on the 292-image Hayashi severity test set."*
* **Audit Finding:** Underlying weights and raw predictions missing on local disk; fusion configuration unrecoverable.
* **Status:** **`DO NOT USE IN MANUSCRIPT`** (`BLOCKED`)
"""

with open('journal_results_final_v6/04_results_evidence_audit/RESULTS_EVIDENCE_AUDIT_V6.md', 'w') as f:
    f.write(content.strip() + '\n')

print('Created 04_results_evidence_audit/RESULTS_EVIDENCE_AUDIT_V6.md')
