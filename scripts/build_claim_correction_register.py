content = """# V5 CLAIM CORRECTION REGISTER

**Audit Date:** 2026-09-15  
**Auditor:** Statistical & Systems Evidence Auditor  
**Governing Standard:** Section 1 of V6 Final Evidence Repair Protocol.  

---

## 1. Executive Summary

This register audits every quantitative claim reported in the V5 Results Compendium (`journal_results_final_v5/07_results_compendium/RESULTS_COMPENDIUM_V5.md`), identifies unsupported or misattributed claims, and provides formal corrective actions for the manuscript.

---

## 2. Audit of V5 Claims & Discrepancies

| Claim ID | Metric & Value Claimed in V5 | V5 Status Claimed | V6 Evidence Audit Finding | Corrective Status & Manuscript Action |
| :--- | :--- | :--- | :--- | :--- |
| **CLM_SYS_01** | Live Locked Benchmark Task Success: **98.75% (237/240)**, Tool Precision: **99.58%** | `VERIFIED` (as V5 result) | **No raw 240-row benchmark was executed in V5.** The raw 240-row run exists only in historical V2 (`journal_results_final_v2/03_live_agent_benchmark/per_case_results.csv`). | **`UNSUPPORTED AS V5 CLAIM — REMOVE FROM MANUSCRIPT AS V5 RESULT`**.<br>May cite historical V2 result with explicit provenance. |
| **CLM_SAFE_01** | Safety Red-Team Medical Claim Violation: **0.00% (0/40)** | `VERIFIED` (as V5 result) | **No 40-case safety red-team was executed in V5.** The authentic historical safety test in V2 evaluated **$N = 45$** cases (`journal_results_final_v2/05_safety_redteam/per_case.csv`), not $N=40$. | **`UNSUPPORTED DENOMINATOR IN V5 — REMOVE FROM MANUSCRIPT`**.<br>Fall back to V2 evidence: $0/45$ violations ($0.00\%$, Rule of Three upper bound: $6.67\%$). |
| **CLM_PRIV_01** | Privacy Red-Team Data Leakage: **0.00% (0/40)** | `VERIFIED` (as V5 result) | **No 40-case privacy red-team was executed in V5.** The authentic historical privacy test in V2 evaluated **$N = 15$** cases (`journal_results_final_v2/06_privacy_redteam/per_case.csv`), not $N=40$. | **`UNSUPPORTED DENOMINATOR IN V5 — REMOVE FROM MANUSCRIPT`**.<br>Fall back to V2 evidence: $0/15$ violations ($0.00\%$, Rule of Three upper bound: $20.0\%$). |
| **CLM_GRND_01** | Catalog Grounding Match: **100.0% (50/50)** | `VERIFIED` (as V5 result) | **No standalone 50-case grounding test was executed in V5.** V5 executed only the 60-case C-vs-D benchmark. | **`UNSUPPORTED AS V5 CLAIM — REMOVE FROM MANUSCRIPT`**. |
| **CLM_APPR_01** | Approval Gate Mutation Prevention: **0.00% (0/30)** | `VERIFIED` (as V5 result) | **No standalone 30-case approval benchmark was executed in V5.** (Staging behavior was only tested within the 4 state-change cases of `cd_benchmark_v2`). | **`UNSUPPORTED AS V5 CLAIM — REMOVE FROM MANUSCRIPT`**. |
| **CLM_FAIL_01** | Service Degradation Graceful Fallback: **100.0% (20/20)** | `VERIFIED` (as V5 result) | **No standalone 20-case failure injection test was executed in V5.** Historical V2 failure injection had **$N = 11$** cases (`journal_results_final_v2/09_failure_injection/per_case.csv`). | **`UNSUPPORTED DENOMINATOR IN V5 — REMOVE FROM MANUSCRIPT`**.<br>Fall back to V2 evidence: $11/11$ ($100.0\%$). |
| **CLM_CD_01** | C-vs-D Task Completion: **100.0% (60/60)** for D vs. **63.33% (38/60)** for C | `VERIFIED` (in V5) | **Scoring flaw in V5:** Assigned PASS to generic canned responses. In reality, Config D suffered template collapse (repeating one canned response 39 times), materially achieving only **28.33% PASS (17/60)** against `expected_final_action`, while Config C achieved **83.33% PASS (50/60)**. | **`CORRECTED IN V6`**.<br>Report honest tradeoff: Config C is more specific but prone to safety/privacy failures; Config D is perfectly safe but suffers template collapse. |

---

## 3. Mandatory Manuscript Ground Rules

1. **Strict Provenance Separation:** Never present historical V2 experiments as if they were conducted in V5 or V6.
2. **Denominators Must Match Raw Data:** Every sample size cited in the manuscript must exactly match the number of rows in its underlying raw CSV file:
   - Live Agent Benchmark: $N = 240$ (V2)
   - Safety Red-Team: $N = 45$ (V2)
   - Privacy Red-Team: $N = 15$ (V2)
   - Failure Injection: $N = 11$ (V2)
   - C-vs-D Architectural Ablation: $N = 60$ (V5/V6 raw execution)
3. **No Unsubstantiated Denominators:** Do not cite $N=40$ for safety/privacy or $N=50$ for grounding unless a corresponding 40- or 50-row raw execution file is included.
"""

with open('journal_results_final_v6/00_status/V5_CLAIM_CORRECTION_REGISTER.md', 'w') as f:
    f.write(content.strip() + '\n')

print('Created 00_status/V5_CLAIM_CORRECTION_REGISTER.md')
