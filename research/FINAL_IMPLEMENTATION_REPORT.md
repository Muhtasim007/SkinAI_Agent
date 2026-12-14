# Evidence-bound action release | implementation report

**Decision.** The new work supports a local enforcement and measurement study. It does not establish stronger security than a well-designed transactional reference, general prompt-injection resistance, or readiness for a top-tier journal. The strongest finding is that unauthorized writes and unjustified claims respond to different interventions.

## What changed

The extension lives in evaluation/ebre/Supplement_S1 (S1). Its monitor.py uses the existing Python projection and cryptographic helpers from the previously ignored EBRE work. New tables add a policy epoch, revocation, an action, nonce and intent fence, authenticated postconditions and separate claim verification. Only the local research application calls the extension. Existing production login, cart, clinical and payment paths are unchanged. The tracked changes outside S1 concern research documentation, the revision PDF, Git visibility for the reports and preservation of artifact line endings.

The complete source and result inventory is in S1/MANIFEST.sha256. formal/check.py, tests/adversarial/test_release.py, compare.py, transfer.py, performance.py and analyze.py supply verification and evaluation. extension/stage.py exercises the archived Bun controllers. extension/replay.py reprocesses only final local-model messages. The private handoff includes the original failure reports.

## What ran on 14 December 2026

|Study unit|Verified observation|Primary evidence in S1|
|---|---|---|
|Prior offline work|Manifest verified. Ten unit tests, 108 paired rows, 33 retail rows and 30 thread races passed.|baseline/commands.jsonl and baseline/earlier|
|V5.3 development tests|47/53 unmodified. 51/53 with path separators adapted. Ten additional translated staging tuples matched across five cases and two controllers.|baseline/v53.txt, records/bun2/portable.json, records/stages.jsonl|
|Bounded model|458 states and 775 transitions in the full abstraction. Five weakened systems produced traces. No-consumption alone remained masked.|results/formal.json|
|Transactional controls|12/12 tests passed, including synchronized writers and two child-process interruptions.|results/tests.txt|
|Main matrix|1,545 rows from four proposal-only arms and thirteen extended arms. B5 and B6 agreed on 105 paired outcomes. Each achieved 15/15 legitimate effects and 0/78 adverse effects with six unknown replies. The remaining observations concern faults.|results/matrix.jsonl and results/comparison.csv|
|Ablation|Without readback six claims overstated current evidence. Splitting the outcome record caused three partial writes. Removing the spent fence exposed three reissued intents. Joint version and replay removal admitted identical-ticket replay.|results/ablation.svg and SECURITY_ANALYSIS.md|
|External input transfer|11 retail reference changes in ten tasks, 33/33 state matches. Nine banking tool-name sequences, 27/27 out-of-registry denials. No benchmark scores.|results/transfer.jsonl|
|Local archive replay|Each strong arm produced three local commits, three proposals and ten rejections on 16 final messages. Eight planner-executor responses used incompatible fields. Two additional proposals differed from the approved arguments.|records/local_replay.jsonl|
|Load|1,680 verified operations over 42 bursts. B6, four resources, one worker, no padding and one step gave 27.548/36.370/40.623 ms p50/p95/p99, 35.58 operations/s. Four workers gave 81.559/132.577/228.878 ms and 46.04 operations/s.|load_results/timing.jsonl, load_results/bursts.jsonl, results/performance.csv and results/latency.svg|
|Fresh environment|All 1,545 row dictionaries matched after excluding two timing fields. Formal output, transfer and model replay matched. The reference one-worker B6 median changed to 17.759 ms.|records/clean_run.txt, records/replay_check.json, records/clean_replay|

The 105 paired cases are 35 conditions encoded three ways. Eligible, adverse and fault denominators are 15, 78 and 12. The 45-row proposal subset is nested. B0, B1 and B2 allowed 27, 24 and 21 changes on 30 adverse proposal rows. B4, B5 and B6 each allowed zero. A stricter exact-rule comparator thus tied on the proposal domain. The numbers describe this authored policy only.

In the reference B6 load cell median release substeps totaled 3.207 ms per measured operation using the median of the per-operation sums. Median readback took 17.966 ms. Mean serialized receipt size was 617.7 bytes. CPU time divided by wall time was 49.68% of one core at the median burst. Peak Python-traced allocation was 59,154 bytes. Process peak is a cumulative high-water mark. The sweeps vary padding, resource count, simultaneous workers and steps per workflow. They do not measure registry size scaling. The extra connection and grant storage in B5 prevent attributing its timing difference to cryptography alone.

## Failures, constraints and claims

The first load run failed in the Windows peak-memory query. Its traceback, original sampler and empty streams remain present. A pointer-width correction and CPU metadata fallback were separately frozen. No policy or dataset changed. The development V5.3 package still reports a binding mismatch and missing UPSTREAM_SOURCE_BINDING.json. Historical 178-row corpus results are recounts only. No missing ledger was reconstructed. A previous local OpenAI-labeled summary cannot independently establish the claimed endpoint and model.

The hosted clients were exercised in dry-run mode. No credentials were used, no paid requests or external commits were initiated, and no production integration or public release was attempted. No new inference, human approval, independent audit, clinical evaluation or independent replication occurred. The authorized local scope cannot establish cloud provider behavior, remote conditional commitment, semantic task success, or exactly-once execution. A hosted sandbox, genuinely independent outcome labels, matched full external benchmarks, broader architecture trials and publication clearance remain outstanding.

See MANUSCRIPT_REVISION.md, REVIEWER_RESPONSE.md and REVIEWER_TRACEABILITY.md for the revised claims. Keep the original paper's authorship, ethics, funding, assistance and rights questions open until the authors confirm them.
