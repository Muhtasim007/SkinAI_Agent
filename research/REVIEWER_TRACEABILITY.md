# Review traceability

For the 18 December snapshot, see [the ten-requirement response and reporting corrections](SUPERVISOR_RESPONSE.md), [claim ledger](CLAIM_TO_EVIDENCE.md) and [implementation, threat and ablation matrix](PROPERTY_AND_THREAT_MATRIX.md). The dated results below concern earlier revisions.

All new paths below are relative to evaluation/ebre/Supplement_S1 unless otherwise stated. R denotes the numbered objections. C denotes clarifications and A the recommended extensions. Baselines and planned checks were recorded before the new comparison.

|Review|Implementation and check|Evidence and measure|
|---|---|---|
|R1, A1|research/NOVELTY_ANALYSIS.md, formal/check.py. Compare a current claim with history under intervening writes.|formal.json, reachable counterexamples and positive witnesses|
|R2|compare.py, portable.py, native AgentOS authorization and centralized reference|matrix.jsonl, matched state decisions. baseline/v53.txt for original scope|
|R3, A3|transfer.py and portable.py, provider and controller strata|transfer.jsonl, portable results, distinct task counts|
|R4|monitor.py and tests/adversarial, fresh SQLite connection and process exit|tests.txt, persisted changes versus proposals|
|R5, A5|compare.py, component removals and interactions|summary.json, effect and claim disagreements|
|R6, A4|research/THREAT_MODEL.md, formal/check.py, tests/adversarial|formal.json, matrix.jsonl, tests.txt, rejected and applied counts|
|R7, A2|monitor.py, conditional writes and authenticated evidence|races, stale/revoked/replayed grants and recovery tests|
|R8|performance.py, analyze.py|timing.jsonl, latency quantiles, storage, throughput and CPU|
|R9|reproduce.py, manifest, baseline/commands.jsonl|clean replay, hash verification, previous failures|
|C1–2|Remove Paper B. See REPOSITORY_AUDIT.md, engine.ts and controller.ts.|C* common loop vs D governed plan|
|C3–5|See BASELINE_STATUS.md and recovery recounts|178 fixture agreements, 10 workflow completions, 5/6 kills and one invalid|
|C6|monitor.py, proposal and commit branches|separate state and pending oracles|

## Evidence after execution

|Review|Observed result and remaining gap|
|---|---|
|R1, A1|results/formal.json has 458 states, 775 full transitions and separating traces. Novelty relative to all prior protocols remains open.|
|R2|results/comparison.csv contains zero status or application-state differences in 105 B5/B6 pairs. records/stages.jsonl has ten translated B3/B6 tuples. B3 has no inventory arm.|
|R3, A3|results/transfer.jsonl gives 33 retail and 27 registry rows. records/local_replay.jsonl gives 32 replays of 16 archived responses. results/{openai,anthropic,gemini}.json each report NOT_RUN for live requests.|
|R4|results/tests.txt shows crash and storage recovery. No remote transaction validation.|
|R5, A5|results/ablation.svg and comparison.csv retain nine deletions and two interactions, including the zero-effect provenance deletion.|
|R6, A4|SECURITY_ANALYSIS.md links the controlled threats to named fixtures, oracle failures and remaining semantic gaps.|
|R7, A2|records/clean_replay/tests.txt repeats the 12 checks including a blocked competing writer. Both receipt and intent replay paths are covered.|
|R8|load_results/ contains 1,680 operation rows after the failed results/performance.txt attempt. results/performance.csv and latency.svg show descriptive costs.|
|R9|records/replay_check.json records full equality excluding timing. Independent or public reproduction remains open.|
|C1–6|MANUSCRIPT_REVISION.md sections 1, 3, 6 and 8 replace the ambiguous terminology and separate proposals, effects, oracles and workflow outcomes.|
