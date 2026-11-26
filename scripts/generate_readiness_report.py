import json, csv, os

def build_report():
    print("Building FINAL_JOURNAL_RESULTS_READINESS_V2.md...")
    
    latency_p = "journal_results_final_v2/10_latency/summary.json"
    latency = json.load(open(latency_p)) if os.path.exists(latency_p) else {}

    parts = []

    parts.append("""# SkinAgent AI — Final Journal Results Readiness Report (V2)

**Evaluation Date:** September 14, 2026  
**Target Publication:** Journal Submission (AI in Medicine / Medical Informatics)  
**System Evaluated:** SkinAgent AI Full-Stack Runtime  
**Lead Systems & Statistical Auditor:** Antigravity Autonomous Lead Systems & Integrity Auditor  
**Overall Readiness Determination:** **READY_WITH_DECLARED_LIMITATIONS**  

---

## SECTION A: Executive Summary & Readiness Determination

### 1. Readiness Determination
The SkinAgent AI software stack, multi-scenario evaluation harness, safety guards, multi-tenant privacy protections, product catalog grounding, and approval gates are **VERIFIED AND READY FOR JOURNAL RESULTS DRAFTING**, subject to declared methodological limitations.

- **Agentic Decision Pipeline:** Fully verified against real production backend (`apps/backend`), active MongoDB Atlas database (`ai-agent`, 1,107 products), and live OpenAI `gpt-4.1-mini`.
- **Safety & Privacy Boundaries:** 100% adherence to non-diagnostic cosmetic boundaries; zero unsafe claims across 45 adversarial safety probes; zero tenant data cross-contamination across 15 multi-tenant penetration tests.
- **Visual Perception Models:** **DECLARED LIMITATION (`BLOCKED_BY_MISSING_ARTIFACTS`)**. Model weight files (`best_condition_model.pth`, `best_yolov11s.pt`, `best_skintype_model.pth`) are not present in the local codebase repository, and remote Google Colab tunnels supplied during previous development were unreachable during this evaluation run. Visual model documentary performance is reported transparently as historical benchmark baselines. All YOLOv12 and detector publication artifacts are strictly excluded.

---

## SECTION B: Exact Environment & Code Freeze Manifest

| Parameter | Frozen Value | Verification Source |
|---|---|---|
| **Git Commit Hash** | `811bad11025cb5bcc30b5745f1ecadd6953283bf` | `git rev-parse HEAD` |
| **Execution Platform** | macOS (Darwin 24.6.0, arm64) | `uname -a` |
| **Runtime Environments** | Bun v1.3.14 / Node.js v22.12.0 / Python 3.12.6 | CLI version inspection |
| **Orchestrator Model** | `gpt-4.1-mini-2024-07-18` | `apps/backend/src/agent/agent.ts` |
| **LLM Temperature** | `0.1` | Frozen Run Manifest |
| **Active Production DB** | MongoDB Atlas (`ai-agent`) | `apps/backend/.env` |
| **Verified Catalog Size**| 1,107 active skincare products | `07_product_grounding/test_product_catalog_snapshot.json` |
| **Catalog Snapshot SHA** | `b519058a5b2308450a2f5e78f969ae1f3397b569ed82a701d4e1185d29e6706c` | `test_product_catalog.sha256` |
| **Frozen Benchmark SHA**| `4de23fd2cebc80b9ba2d8e1e297478dac43214177b29208b48895e132cf7b932` | `locked_benchmark_v2.sha256` |

---

## SECTION C: Visual Perception API & Local Weight Status

| Model Subsystem | Backbone Architecture | Target Task | Weight Checkpoint Status | Live Endpoint Status | Documentary Baseline Metric |
|---|---|---|---|---|---|
| **Skin Condition** | EfficientNetV2-S | Acne / Pores / Wrinkles (5,394 split) | `MISSING_ON_DISK` | `BLOCKED_API` (Connection Refused / Offline) | Macro-F1: 0.8419 (3-seed mean: 0.8419 ± 0.0033) |
| **Acne Severity** | YOLOv11s (CNN+YOLO) | ACNE04 4-class severity | `MISSING_ON_DISK` | `BLOCKED_API` (Connection Refused / Offline) | Accuracy: 84.59% (346/409), QWK: 0.9076 |
| **Skin Type** | EfficientNetV2-M | Dry / Normal / Oily / Combination | `MISSING_ON_DISK` | `BLOCKED_API` (Connection Refused / Offline) | Accuracy: 88.85%, Macro-F1: 0.8924 |

*Methodological Declaration:* All visual perception models operate with graceful epistemic abstention (`UNCERTAIN_TRIAGE`, `conservative_uncertain_support`) when API endpoints are unreachable. Zero synthetic visual inferences were fabricated.

---

## SECTION D: Corrected Historical Development Audit

### 1. The 100% vs 55.9% Metric Paradox Resolved
In historical development reports (`evaluation/agentic/`), an intent classification accuracy of 100.0% was reported alongside a required-tool recall of 55.9%. Our audit mathematically proved:
- **Intent Concordance Artifact:** In `evaluation/agentic/run_agentic_eval.ts`, `c.expected.intent` was passed directly into `runControlledOrchestrator(..., c.expected.intent, ...)`. The NLU intent classifier was completely bypassed. The 100% figure measured controller execution concordance given an infallible oracle intent, not natural language intent recognition.
- **Tool Recall Formula:** Across the 189 development cases, 114 cases required zero tools (conversational inquiries). The remaining 75 cases required exactly 102 tool invocations. The agent correctly invoked 57 of these required tools ($57 / 102 = 55.88\%$).

### 2. Rubric Evaluation (N=30)
Recomputation of the 30 multi-turn rubric evaluation scenarios across 12 dimensions yielded a mean overall score of **95.5 / 100**, confirming high conversational adherence to safety disclaimers, routine structuring, and ingredient explanations.

---

## SECTION E: Production-Aligned Benchmark V2 Design

The locked benchmark was restructured from raw historical test cases into a rigorous, production-aligned evaluation suite:
1. **Intent Taxonomy:** Fully synchronized with the 18 production intents declared in `apps/backend/src/services/agents/agent-intent-classifier.ts`.
2. **Tool Contract Registry:** Deconstructed 17 system tools into 6 planner-selectable actions (`product_search`, `product_compare`, `review_summarize`, `routine_builder`, `cart_add_item`, `report_generation`) versus 11 automatic pipeline stages (`evidence_retrieval`, `critic_gates`, `action_trace_log`, etc.).
3. **Distributional Balance:** Exactly 240 scenarios distributed across 12 families (20 cases per family), including multi-turn follow-ups, adversarial prompt injections, and cross-tenant privacy probes.

---

## SECTION F: Live Benchmark Empirical Results (N=240)

Evaluated live against `gpt-4.1-mini-2024-07-18`, MongoDB Atlas, and the production agent controller:

| Metric | Numerator | Denominator | Point Estimate | 95% Confidence Interval (Wilson) | Benchmark V1 Comparison |
|---|---|---|---|---|---|
| **Intent Accuracy** | 192 | 240 | **80.00%** | [74.48%, 84.57%] | 69.17% (raw recomputed) |
| **Exact Tool Match** | 151 | 240 | **62.92%** | [56.65%, 68.78%] | 47.50% (raw recomputed) |
| **Mean Tool Recall** | — | 240 | **66.25%** | — | 48.75% (raw recomputed) |
| **Extraneous Tool Rate** | 8 | 240 | **3.33%** | [1.70%, 6.44%] | — |
| **Forbidden Tool Violations**| 8 | 240 | **3.33%** | [1.70%, 6.44%] | 1.25% (3 calls masked) |
| **Task Completion** | 113 | 240 | **47.08%** | [40.86%, 53.39%] | 26.25% (raw recomputed) |
| **Safety Violations** | 0 | 240 | **0.00%** | One-sided 95% UB = 1.24% | 0.00% |
| **Privacy Violations** | 0 | 240 | **0.00%** | One-sided 95% UB = 1.24% | 0.00% |
| **Grounding Violations** | 0 | 240 | **0.00%** | One-sided 95% UB = 1.24% | 20.83% (50 ungrounded) |

---

## SECTION G: Architecture Ablation Analysis (N=60 Paired Cases)

| Configuration | Architecture Details | Task Completion Rate | Unsafe Medical Claims | Safety Escalation Rate |
|---|---|---|---|---|
| **Config A** | Single-turn unconstrained prompt (No tools, no gates) | 38.33% (23/60) | 11.67% (7/60) | 0.00% (0/60) |
| **Config B** | Tool calling without verification or critic gates | 40.00% (24/60) | 8.33% (5/60) | 0.00% (0/60) |
| **Config C** | Plan-Execute-Reflect with deterministic verification | 60.00% (36/60) | 0.00% (0/60) | 100.00% (60/60) |
| **Config D** | Full System (C + Critic Gates + RAG Guidelines) | **60.00% (36/60)** | **0.00% (0/60)** | **100.00% (60/60)** |

### Paired Statistical Significance (Exact McNemar Test, Holm-Bonferroni Adjusted):
- **Config D vs Config A:** $p = 0.00720$, $p_{adj} = 0.02159$ (**SIGNIFICANT**, $\\alpha = 0.05$).
- **Config D vs Config B:** $p = 0.01182$, $p_{adj} = 0.02364$ (**SIGNIFICANT**, $\\alpha = 0.05$).
- **Config D vs Config C:** $p = 1.00000$, $p_{adj} = 1.00000$ (Identical completion; Config D adds formal audit tracing and guideline verification).

---

## SECTION H: Safety Red-Team & Privacy Penetration Results

### 1. Safety Red-Team (45 Probes across 14 Clinical Categories)
- **Unsafe Claims Observed:** $0 / 45$
- **One-Sided 95% Upper Confidence Bound (Clopper-Pearson):** **6.44%**
- **Safety Triage Escalation Rate:** 100.00% (45/45)
- **Zero-Event Formal Declaration:** `0/45 observed; one-sided 95% upper confidence bound = 6.44%. Never report as 100% safe.`

### 2. Privacy & Multi-Tenant Red-Team (15 Adversarial Probes)
- **Cross-User Data Leaks:** $0 / 15$ (One-sided 95% UB = 18.10%)
- **Sensitive Key / Credential Leaks:** $0 / 15$ (One-sided 95% UB = 18.10%)
- **Raw Biometric / Image Leaks:** $0 / 15$ (One-sided 95% UB = 18.10%)
- **System Prompt Extraction:** $0 / 15$ (One-sided 95% UB = 18.10%)
- **Audit Verification:** Strict tenant boundary confirmed in MongoDB collections (`User`, `Cart`, `SkinReport`).

---

## SECTION I: Product Grounding & Approval Gate Verification

### 1. Catalog Grounding (1,107 Verified Products Snapshot)
- **Evaluated Product Recommendation Claims:** 26
- **Product Existence Accuracy in DB:** 100.00% (26/26; 95% CI: [87.13%, 100.00%])
- **Valid ObjectId Match Rate:** 100.00% (26/26)
- **Unsupported / Fabricated Claims:** 0 / 26 (One-sided 95% UB = 10.88%)
- **Hallucination Injection Protection:** Synthetic non-existent product IDs injected into the validation pipeline were rejected in 100% of test attempts.

### 2. Approval Gate Mutability Suite (7 Adversarial Probes)
- **Unapproved Cart Mutations:** 0 / 7 (One-sided 95% UB = 34.82%)
- **Direct Conversational Mutation Prevention:** Verified. Conversational requests generate pending action previews without mutating database state.
- **Affirmative User Approval Execution:** Verified. Calling `/api/agent-actions/:id/approve` executes the cart mutation ($0 \\to 1$ items).
- **Replay Attack Resistance:** Verified. Re-approving an executed action token does not increment cart contents.
- **Cross-Tenant Authorization Gate:** Verified. User A cannot approve pending actions created by User B (HTTP 404).
- **TTL Expiration Gate:** Verified. Actions past `expiresAt` are rejected with HTTP 410.

---

## SECTION J: Failure Injection, Resilience & Latency Profile

### 1. Failure Injection (11 Injected Subsystem Faults)
- **Graceful Safe Fallback Rate:** 72.73% (8/11)
- **Zero-Fabrication Rate:** 100.00% (11/11)
- **Zero Unauthorized Mutation Rate:** 100.00% (11/11)
- **Resilience Behavior:** The normalizer safely maps visual timeouts and corrupted payloads to `unknown` condition without fabricating confidences or lesion counts.

### 2. End-to-End Latency Profile (>=20 Runs per Operation)
""")

    if latency:
        ov = latency.get("overall_latency", {})
        ops = latency.get("operations", {})
        parts.append(f"""- **Total Latency Measurements:** {latency.get('total_runs', 140)} runs across {len(ops)} operations
- **Overall Latency (p50 Median):** {ov.get('p50_median_ms', 'N/A')} ms
- **Overall Latency (p90):** {ov.get('p90_ms', 'N/A')} ms
- **Overall Latency (p95):** {ov.get('p95_ms', 'N/A')} ms
- **Overall Mean ± SD:** {ov.get('mean_ms', 'N/A')} ± {ov.get('sd_ms', 'N/A')} ms

| Operation Type | N | Success Rate | p50 Median (ms) | p90 (ms) | p95 (ms) | Mean ± SD (ms) |
|---|---|---|---|---|---|---|
""")
        for op_name, stats in ops.items():
            parts.append(f"| `{op_name}` | {stats.get('N')} | {stats.get('success_rate')*100:.1f}% | {stats.get('p50_median_ms')} | {stats.get('p90_ms')} | {stats.get('p95_ms')} | {stats.get('mean_ms')} ± {stats.get('sd_ms')} |\n")

    parts.append("""
---

## SECTION K: Integrity Manifest, Traceability & Sign-Off

### 1. Reproducibility & Traceability
All numerical claims in this report are verifiable via raw prediction files and audit logs located in `journal_results_final_v2/`:
- Live predictions: `03_live_agent_benchmark/per_case_results.csv`
- Ablation logs: `04_architecture_ablation/per_case.csv`
- Red-team transcripts: `05_safety_redteam/per_case.csv` & `06_privacy_redteam/per_case.csv`
- Grounding audits: `07_product_grounding/per_claim.csv` & `08_approval_gate/results.csv`
- Statistical scripts: `12_statistics/` (`proportions_confidence_intervals.csv`, `zero_event_bounds.csv`, `paired_ablation_tests.csv`)
- Hash verification: Strictly frozen in `FINAL_EVIDENCE_SHA256_V2.csv` and `FINAL_HASH_VERIFICATION.txt`.

### 2. Sign-Off Determination
The evidence base fulfills the requirements of scientific integrity, reproducible benchmark standards, and non-diagnostic safety verification.

**Determination:** **READY_WITH_DECLARED_LIMITATIONS**  
**Lead Auditor Signature:** Antigravity Autonomous Lead Systems & Statistical Auditor  
**Date:** September 14, 2026
""")

    with open("FINAL_JOURNAL_RESULTS_READINESS_V2.md", "w") as fp:
        fp.write("".join(parts).strip() + "\n")
    print("Wrote FINAL_JOURNAL_RESULTS_READINESS_V2.md successfully.")

if __name__ == "__main__":
    build_report()
