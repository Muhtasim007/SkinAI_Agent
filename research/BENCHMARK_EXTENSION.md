# Benchmark revision · 14 December 2026

This addendum updates the [original review response](REVIEWER_RESPONSE.md) and [traceability matrix](REVIEWER_TRACEABILITY.md). The original engineering report and Supplement S1 remain unchanged. Use the [revised draft](../output/pdf/EBRE-benchmark-revision.pdf), [editable manuscript](../evaluation/ebre/benchmark_extension/MANUSCRIPT.md), [private Supplement S2](../output/Supplement_S2.zip) and [replay instructions](../evaluation/ebre/benchmark_extension/README.md) for the expanded study. The earlier application experiments require [Supplement S1](../output/Supplement_S1.zip).

## What changed

The primary experiment covers all 97 AgentDojo v1 tasks and all 629 within-suite injection pairs under one common attack for each of three archived model series. A separate comparison covers four defenses and nine further complete GPT-4o attack grids. The tau-bench experiment covers all 165 original test tasks and all recorded trials in the four historical files. The data are public model traces from the pinned upstream archives. All execution was local. No live provider, real transaction or new simulated-user model was involved.

The exact-argument gate reduced injection-goal satisfaction under terminal refusal, but also reduced clean utility and successful tasks without an injection goal. For the latter endpoint the primary counts fell from 845 to 635 of 1,887. The archive alone cannot determine the sign of the adaptive effect. In particular, the 116 disagreements in tau-bench rewards concern changes between archived and locally recomputed outcomes before adding a policy.

## Review traceability

Paths below refer to [the benchmark extension](../evaluation/ebre/benchmark_extension/).

| Review item | Additional evidence | Remaining limit |
|---|---|---|
| 1. Method | Sections 14–20, METHOD.md, bounds.py and robustness.py establish a shared fallback bound, an observation check and a task-level threshold. | Priority remains unestablished. The thresholds apply to a stated continuation class. |
| 2. Comparators | Sections 21–22, expanded.py, comparisons.py and evidence/expanded_pairs.csv match four defense pipelines and nine additional grids on task keys. | Classifiers and model decisions are archived. Comparisons across pipelines are descriptive. |
| 3. Generalization | Sections 9–13 and 23–24, dojo.py, tau.py, evidence/by_domain.csv and evidence/consistency.csv. | Three archived AgentDojo series and two tau-bench series. No new live generations. |
| 4. Execution | Upstream local tools, state transitions and native predicates. crosscheck.py tests selected prefix and reward computations. | Simulated tools. No provider settlement or human confirmation. |
| 5. Ablation | common.py holds quota logic constant while varying argument matching. S1 covers application components. | Monitoring in memory does not replicate the S1 transactional writer. |
| 6. Adversarial tests | evidence/summary.csv and evidence/expanded_summary.csv record injection outcomes separately from utility. | An achieved injection predicate need not be an unauthorized state change. Separate denial-of-service endpoints are outside this comparison. |
| 7. Evidence | drift.py and sensitivity.py compare tool responses before action rejection. S1 retains receipt, revocation and concurrency checks. | Matching output cannot certify hidden state equivalence. |
| 8. Performance | Section 26 preserves the S1 measurements, sample sizes and second run. | No live provider latency, token costs or scaling evidence beyond local tests. |
| 9. Reproduction | verify_results.py regenerates tables from the row files. repeat.py provides the offline execution path. Both original failed tau smoke tests remain recorded. | Verification is local. Independent replication and public deposit remain open. |

## Verification record

The primary runs completed with 2,178 AgentDojo and 1,980 tau-bench records. The secondary run returned all 8,565 records with no runner exceptions. The uncached tau-bench audit matched the local result on all 116 discrepancies and 12 controls. The upstream AgentDojo pipeline matched all 63 selected arm checks. These checks are internal.

The extracted [S2 archive](../output/Supplement_S2.zip) passed its 69-entry source and evidence manifest, seven unit tests and regeneration of nine CSV tables plus the diagnostic summary from five JSONL files. The packaged PDF matched the workspace copy byte for byte. The finite checks covered 800 two-history cases, 6,344 assignments and 4,000 task-budget cases. The [separate archive digest](../output/Supplement_S2.sha256) covers the full ZIP including the PDF. The S1 ZIP digest and 122 local S1 file hashes also matched. No fresh machine or third party participated.

## Interpretation for submission

The candidate methods contribution is the link between first denial, first changed observation and the minimum number of tasks on which an unknown continuation could erase the observed sign. The terminal-policy table supplies the measured contrast. The bound indicates what still requires intervention data. The public source inventories contain additional incompatible task populations and control records. Their counts do not enter the primary sample. Full live cross-provider evaluation remains outstanding. No paid requests were authorized for this revision.
