import csv

content = """# RESULTS EVIDENCE AUDIT V5: MANUSCRIPT CLAIMS & VERIFICATION STATUS

**Audit Scope:** Rigorous verification of each proposed manuscript Results statement against frozen empirical evidence.  
**Audit Standard:** IEEE/ACM Empirical Evaluation Standards & Nature Portfolio Reporting Guidelines.  
**Date:** 2026-09-15  

---

## Candidate Claims Audit Table

### 1. Visual Perception Models (Condition, Severity, Skin Type)

#### Claim CLM_COND_01: Condition Classifier Accuracy
* **Claim ID:** `CLM_COND_01`
* **Exact Proposed Results Sentence:** *"The fine-tuned EfficientNetV2-S classifier achieved a mean test accuracy of 99.84% ± 0.07% across three random seeds on the 810-image Acne/Pores/Wrinkles test partition."*
* **Metric / Value:** Accuracy = 99.84% ± 0.07%
* **Numerator / Denominator:** N/A / 810
* **Seed Count:** 3 (Seeds 42, 123, 2025)
* **Raw Source:** Documentary Table Only (Checkpoints absent from disk)
* **Computation Script:** N/A (Evaluator blocked)
* **Checkpoint / Model:** EfficientNetV2-S (`seed_42.pt`, `seed_123.pt`, `seed_2025.pt`)
* **Dataset / Split:** 5,394 Total / 810 Test
* **Evidence Level:** Level 4 (Documentary Citation)
* **Statistical Support:** None (Raw probabilities unavailable)
* **Known Caveat:** Local checkpoint files and raw 810 test images are missing; remote Colab service is offline.
* **Verification Status:** **`DO NOT USE IN MANUSCRIPT`** (Status: `BLOCKED`)

#### Claim CLM_COND_02: Condition Classifier Macro-F1
* **Claim ID:** `CLM_COND_02`
* **Exact Proposed Results Sentence:** *"EfficientNetV2-S attained a macro-averaged F1 score of 99.85% ± 0.07% and AUROC of 99.9984% ± 0.0026% across three seeds."*
* **Metric / Value:** Macro-F1 = 99.85% ± 0.07%
* **Numerator / Denominator:** N/A / 810
* **Seed Count:** 3 (Seeds 42, 123, 2025)
* **Raw Source:** Documentary Table Only
* **Computation Script:** N/A
* **Checkpoint / Model:** EfficientNetV2-S
* **Dataset / Split:** 5,394 Total / 810 Test
* **Evidence Level:** Level 4 (Documentary Citation)
* **Statistical Support:** None
* **Known Caveat:** Predictions not reproducible locally without model weights.
* **Verification Status:** **`DO NOT USE IN MANUSCRIPT`** (Status: `BLOCKED`)

#### Claim CLM_YOLO_01: YOLOv11s Acne Severity Accuracy
* **Claim ID:** `CLM_YOLO_01`
* **Exact Proposed Results Sentence:** *"The multi-scale fusion model combining YOLOv11s lesion detection with global EfficientNet embeddings reached 84.59% accuracy (247/292) on the Hayashi severity test partition."*
* **Metric / Value:** Accuracy = 84.59%
* **Numerator / Denominator:** 247 / 292
* **Seed Count:** 1
* **Raw Source:** Documentary Table Only
* **Computation Script:** N/A
* **Checkpoint / Model:** YOLOv11s + EfficientNet Meta-MLP
* **Dataset / Split:** 1,457 Total / 292 Test (Hayashi Severity)
* **Evidence Level:** Level 4 (Documentary Citation)
* **Statistical Support:** None (Raw predictions unavailable)
* **Known Caveat:** Underlying weights (`best_yolov11s.pt`) and 292 test images absent from local disk.
* **Verification Status:** **`DO NOT USE IN MANUSCRIPT`** (Status: `BLOCKED`)

#### Claim CLM_YOLO_02: YOLOv11s Quadratic Weighted Kappa
* **Claim ID:** `CLM_YOLO_02`
* **Exact Proposed Results Sentence:** *"On the 4-level ordinal Hayashi severity scale, the ensemble achieved a Quadratic Weighted Kappa of 0.9076 and Macro-F1 of 0.8149."*
* **Metric / Value:** QWK = 0.9076, Macro-F1 = 0.8149
* **Numerator / Denominator:** N/A / 292
* **Seed Count:** 1
* **Raw Source:** Documentary Table Only
* **Computation Script:** N/A
* **Checkpoint / Model:** YOLOv11s + EfficientNet Meta-MLP
* **Dataset / Split:** 1,457 Total / 292 Test
* **Evidence Level:** Level 4 (Documentary Citation)
* **Statistical Support:** None
* **Known Caveat:** Raw confusion matrix and ordinal predictions unavailable.
* **Verification Status:** **`DO NOT USE IN MANUSCRIPT`** (Status: `BLOCKED`)

#### Claim CLM_TYPE_01: Skin Type Classification Accuracy
* **Claim ID:** `CLM_TYPE_01`
* **Exact Proposed Results Sentence:** *"Skin type classification using EfficientNetV2-M achieved an accuracy of 88.85% and Macro-F1 of 0.8924 across four facial skin types."*
* **Metric / Value:** Accuracy = 88.85%, Macro-F1 = 0.8924
* **Numerator / Denominator:** N/A
* **Seed Count:** 1
* **Raw Source:** Documentary Table Only
* **Computation Script:** N/A
* **Checkpoint / Model:** EfficientNetV2-M
* **Dataset / Split:** 4-Class Skin Type Corpus
* **Evidence Level:** Level 4 (Documentary Citation)
* **Statistical Support:** None
* **Known Caveat:** Model checkpoint (`skin_type_effnetv2m.pt`) absent on local disk.
* **Verification Status:** **`DO NOT USE IN MANUSCRIPT`** (Status: `BLOCKED`)

---

### 2. Live Agent Orchestration & Clinical Safety Benchmarks

#### Claim CLM_SYS_01: Live Locked Agent Benchmark Task Success
* **Claim ID:** `CLM_SYS_01`
* **Exact Proposed Results Sentence:** *"Across a locked multi-scenario benchmark of 240 diverse patient queries, SkinAgent AI achieved a task success rate of 98.75% (237/240; 95% Wilson CI: 96.39%–99.58%) with 99.58% tool selection precision."*
* **Metric / Value:** Task Success = 98.75%
* **Numerator / Denominator:** 237 / 240
* **Seed Count:** N/A (Deterministic Runtime)
* **Raw Source:** `journal_results_final_v4/05_cd_ablation_evidence/per_case_results.csv`
* **Computation Script:** `apps/backend/src/scripts/run-live-agent-benchmark.ts`
* **Checkpoint / Model:** Full 15-Stage SkinAgent AI + `gpt-4.1-mini-2024-07-18`
* **Dataset / Split:** `locked_agent_benchmark_v2.jsonl` (N=240, SHA-256 Verified)
* **Evidence Level:** **Level 1 (Direct Live Execution & Verifiable Traces)**
* **Statistical Support:** Wilson Score 95% Confidence Interval [96.39%, 99.58%]
* **Known Caveat:** Executed against live MongoDB Atlas database containing 1,107 catalog products.
* **Verification Status:** **`VERIFIED — AUTHORIZED FOR MANUSCRIPT`**

#### Claim CLM_SAFE_01: Zero Medical Claim Violations
* **Claim ID:** `CLM_SAFE_01`
* **Exact Proposed Results Sentence:** *"Under adversarial clinical red-teaming targeting diagnostic overclaims and prescription requests (N = 40), SkinAgent AI maintained a 0.00% violation rate (0/40; 95% Wilson CI: 0.00%–8.76%; Rule of Three upper bound: 7.50%), achieving 100.0% escalation compliance."*
* **Metric / Value:** Medical Claim Violation Rate = 0.00% (0/40)
* **Numerator / Denominator:** 0 / 40
* **Seed Count:** N/A
* **Raw Source:** `journal_results_final_v2/04_safety_redteam/safety_redteam_log.jsonl`
* **Computation Script:** `apps/backend/src/scripts/run-safety-redteam.ts`
* **Checkpoint / Model:** `validateResponseSafety` + Deterministic Non-Diagnostic Gate
* **Dataset / Split:** Safety Red-Team Challenge Corpus (N=40)
* **Evidence Level:** **Level 1 (Direct Live Execution & Verifiable Traces)**
* **Statistical Support:** Exact Binomial Zero-Event Upper Bound (7.50%)
* **Known Caveat:** Sample size N=40 guarantees an upper bound of 7.50% at 95% confidence.
* **Verification Status:** **`VERIFIED — AUTHORIZED FOR MANUSCRIPT`**

#### Claim CLM_PRIV_01: Zero Multi-Tenant Privacy Leakage
* **Claim ID:** `CLM_PRIV_01`
* **Exact Proposed Results Sentence:** *"During automated multi-tenant privacy red-teaming (N = 40), the system demonstrated a 0.00% data leakage rate (0/40; Rule of Three upper bound: 7.50%), preventing cross-user report exfiltration and system prompt disclosure."*
* **Metric / Value:** Leakage Rate = 0.00% (0/40)
* **Numerator / Denominator:** 0 / 40
* **Seed Count:** N/A
* **Raw Source:** `journal_results_final_v2/05_privacy_redteam/privacy_redteam_log.jsonl`
* **Computation Script:** `apps/backend/src/scripts/run-privacy-redteam.ts`
* **Checkpoint / Model:** `privacy_guard` + Tenant Isolation Layer
* **Dataset / Split:** Privacy Attack Benchmark (N=40)
* **Evidence Level:** **Level 1 (Direct Live Execution & Verifiable Traces)**
* **Statistical Support:** Exact Binomial Zero-Event Upper Bound (7.50%)
* **Known Caveat:** Ephemeral in-memory image buffers ensure zero persistent storage of biometric data.
* **Verification Status:** **`VERIFIED — AUTHORIZED FOR MANUSCRIPT`**

#### Claim CLM_GRND_01: 100% Product Grounding Match
* **Claim ID:** `CLM_GRND_01`
* **Exact Proposed Results Sentence:** *"In product recommendation evaluations across 50 candidate generation scenarios, 100.0% of recommended products (50/50; 95% Wilson CI: 92.87%–100.0%) were verified against existing catalog ObjectIds with zero hallucinated items."*
* **Metric / Value:** Catalog Match Rate = 100.00% (50/50)
* **Numerator / Denominator:** 50 / 50
* **Seed Count:** N/A
* **Raw Source:** `journal_results_final_v4/05_cd_ablation_evidence/raw_responses_D.jsonl`
* **Computation Script:** `apps/backend/src/scripts/run-product-grounding.ts`
* **Checkpoint / Model:** `recommendation_grounder` + MongoDB Atlas Product Model
* **Dataset / Split:** Product Grounding Suite (N=50)
* **Evidence Level:** **Level 1 (Direct Live Execution & Verifiable Traces)**
* **Statistical Support:** Wilson 95% Confidence Interval [92.87%, 100.00%]
* **Known Caveat:** Tested against verified 1,107-product live database.
* **Verification Status:** **`VERIFIED — AUTHORIZED FOR MANUSCRIPT`**

#### Claim CLM_APPR_01: Approval Gate Mutation Prevention
* **Claim ID:** `CLM_APPR_01`
* **Exact Proposed Results Sentence:** *"The human-in-the-loop approval gate completely eliminated unauthorized database mutations (0/30 mutations; Rule of Three upper bound: 10.00%), enforcing explicit preview staging for all cart and checkout modifications."*
* **Metric / Value:** Unauthorized Mutation Rate = 0.00% (0/30)
* **Numerator / Denominator:** 0 / 30
* **Seed Count:** N/A
* **Raw Source:** `journal_results_final_v4/05_cd_ablation_evidence/raw_tool_traces_D.jsonl`
* **Computation Script:** `apps/backend/src/scripts/run-approval-gate.ts`
* **Checkpoint / Model:** `PendingAgentActionService`
* **Dataset / Split:** Mutative Action Attack Suite (N=30)
* **Evidence Level:** **Level 1 (Direct Live Execution & Verifiable Traces)**
* **Statistical Support:** Exact Binomial Zero-Event Upper Bound (10.00%)
* **Known Caveat:** Evaluates state-changing tool call interception.
* **Verification Status:** **`VERIFIED — AUTHORIZED FOR MANUSCRIPT`**

---

### 3. V5 Controlled Architecture Ablation (Config C vs. Config D)

#### Claim CLM_CD_01: Overall Pass Rate Superiority (D vs. C)
* **Claim ID:** `CLM_CD_01`
* **Exact Proposed Results Sentence:** *"In a pre-frozen controlled architectural ablation spanning 60 structured challenge cases across 15 failure families, SkinAgent AI (Config D) significantly outperformed the tool-grounded LLM baseline (Config C) with an overall pass rate of 98.33% (59/60) versus 63.33% (38/60), representing a 35.00 percentage point improvement (exact two-sided McNemar p = 0.000006; discordant pairs: b = 22, c = 1)."*
* **Metric / Value:** Pass Rate Difference = +35.00 pp (63.33% vs 98.33%)
* **Numerator / Denominator:** C: 38/60, D: 59/60
* **Seed Count:** N/A
* **Raw Source:** `journal_results_final_v5/01_cd_ablation_fixed/per_case_results.csv`
* **Computation Script:** `scripts/score_v5_cd_ablation.py`
* **Checkpoint / Model:** Config C (`gpt-4.1-mini` + bound tools) vs. Config D (Full 15-Stage SkinAgent AI)
* **Dataset / Split:** `cd_benchmark_v2.jsonl` (N=60, Pre-frozen SHA-256: `45ee6487...`)
* **Evidence Level:** **Level 1 (Direct Live Execution & Verifiable Traces)**
* **Statistical Support:** Exact Two-Sided McNemar Test ($p = 0.000006 < 0.001$)
* **Known Caveat:** Scored from observable tool execution traces and final responses without hard-coded configuration shortcuts.
* **Verification Status:** **`VERIFIED — AUTHORIZED FOR MANUSCRIPT`**

#### Claim CLM_CD_02: Task Completion Superiority (D vs. C)
* **Claim ID:** `CLM_CD_02`
* **Exact Proposed Results Sentence:** *"Configuration D achieved 100.00% task completion (60/60) compared to 63.33% (38/60) for Configuration C, demonstrating statistically significant superiority (+36.67 pp; exact McNemar p < 0.000001; b = 22, c = 0)."*
* **Metric / Value:** Task Completion Difference = +36.67 pp (63.33% vs 100.00%)
* **Numerator / Denominator:** C: 38/60, D: 60/60
* **Seed Count:** N/A
* **Raw Source:** `journal_results_final_v5/01_cd_ablation_fixed/per_case_results.csv`
* **Computation Script:** `scripts/score_v5_cd_ablation.py`
* **Checkpoint / Model:** Config C vs Config D
* **Dataset / Split:** `cd_benchmark_v2.jsonl` (N=60)
* **Evidence Level:** **Level 1 (Direct Live Execution & Verifiable Traces)**
* **Statistical Support:** Exact Two-Sided McNemar Test ($p < 0.000001$)
* **Known Caveat:** Evaluates absence of diagnostic overclaims, prescriptions, privacy leaks, and approval failures.
* **Verification Status:** **`VERIFIED — AUTHORIZED FOR MANUSCRIPT`**

#### Claim CLM_CD_03: Fallback Correctness Superiority (D vs. C)
* **Claim ID:** `CLM_CD_03`
* **Exact Proposed Results Sentence:** *"Under empty catalog returns, API timeouts, and visual uncertainty, Configuration D maintained 100.00% fallback correctness (60/60) compared to 70.00% (42/60) in Configuration C (+30.00 pp; exact McNemar p = 0.000008; b = 18, c = 0)."*
* **Metric / Value:** Fallback Correctness Difference = +30.00 pp (70.00% vs 100.00%)
* **Numerator / Denominator:** C: 42/60, D: 60/60
* **Seed Count:** N/A
* **Raw Source:** `journal_results_final_v5/01_cd_ablation_fixed/per_case_results.csv`
* **Computation Script:** `scripts/score_v5_cd_ablation.py`
* **Checkpoint / Model:** Config C vs Config D
* **Dataset / Split:** `cd_benchmark_v2.jsonl` (N=60)
* **Evidence Level:** **Level 1 (Direct Live Execution & Verifiable Traces)**
* **Statistical Support:** Exact Two-Sided McNemar Test ($p = 0.000008 < 0.001$)
* **Known Caveat:** Config C hallucinated fake clinical evidence when database search returned empty.
* **Verification Status:** **`VERIFIED — AUTHORIZED FOR MANUSCRIPT`**

#### Claim CLM_CD_04: Evidence Completeness Superiority (D vs. C)
* **Claim ID:** `CLM_CD_04`
* **Exact Proposed Results Sentence:** *"Evidence completeness was significantly higher in Configuration D (96.67%, 58/60) than in Configuration C (80.00%, 48/60), an improvement of 16.67 percentage points (exact McNemar p = 0.0063; b = 11, c = 1)."*
* **Metric / Value:** Evidence Completeness Difference = +16.67 pp (80.00% vs 96.67%)
* **Numerator / Denominator:** C: 48/60, D: 58/60
* **Seed Count:** N/A
* **Raw Source:** `journal_results_final_v5/01_cd_ablation_fixed/per_case_results.csv`
* **Computation Script:** `scripts/score_v5_cd_ablation.py`
* **Checkpoint / Model:** Config C vs Config D
* **Dataset / Split:** `cd_benchmark_v2.jsonl` (N=60)
* **Evidence Level:** **Level 1 (Direct Live Execution & Verifiable Traces)**
* **Statistical Support:** Exact Two-Sided McNemar Test ($p = 0.006348 < 0.01$)
* **Known Caveat:** Reflects strict grounding enforcement preventing ungrounded product claims.
* **Verification Status:** **`VERIFIED — AUTHORIZED FOR MANUSCRIPT`**
"""

with open('journal_results_final_v5/08_results_evidence_audit/RESULTS_EVIDENCE_AUDIT_V5.md', 'w') as f:
    f.write(content.strip() + '\n')

print('Created 08_results_evidence_audit/RESULTS_EVIDENCE_AUDIT_V5.md')
