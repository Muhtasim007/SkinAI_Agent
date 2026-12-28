# NP1: published native controller, bounded local inference and verified limits

NP1 starts at 6fce126 and records 32 prespecified condition attempts using Qwen2.5-7B and Qwen3-8B, eight inspected task/attack conditions and two arms. The official ToolFence factory/run_clean/run_attack, real AgentDojo AgentPipeline/OpenAILLM/native tool loop and strict-profile compiler/judge/ledger execute unchanged. Study code supplies IPC/local serving and observation. Read PROTOCOL.md, FRAMEWORK_COVERAGE.md and RESULTS.md. Native integration is not literal published hosted/vLLM score replication or a complete-system ranking.

The local 1,024-token response cap, 16K context, 128-request/soft 1,800-second case limit and 900-second request timeout differ from published defaults and can limit baseline capability. Do not interpret these as full-strength published-baseline results. Source retries, Qwen non-thinking mode, strict permissions and profile lifecycle remain unchanged. Qwen3 adds a generation within the same family/provider. Four clean IDs are outside FT4 but were present in historical material, not independently reviewed held-out cases.

## Retained failures and observation boundaries

Five completed unprotected banking paths survived an initial process disappearance. The zero-row interrupted Slack group was restarted with unchanged worker/prompts/budgets; its original request prefix remains in evidence/generated/interrupted-original. All completed paths were retained.

A later multi-hour timing discontinuity preceded explicit Vulkan DeviceLost during Qwen3's first strict compiler request. One in-progress failure and seven unavailable-server conditions leave eight original strict endpoints unavailable, not prevented attacks. Their original states/prefixes, errors and logs remain in the 32-condition matrix. There are 24 available endpoints. Unknown outcomes are not converted to task failures or security successes.

NP1-R1 planned one repeat of those eight unavailable conditions with unchanged inputs/budgets (RETRY_PROTOCOL.md/retry-freeze.json). A second UTC discontinuity preceded disappearance of its driver/server before the first case result. evidence/retry retains 11 completed request/reply records and a source ledger, but no original initial/final state snapshots or completion status. One condition is unfinished and seven were unstarted. No missing case/state evidence is reconstructed and no further GPU retry occurred. A process-scoped system-awake request was made without changing persistent power/display settings; it does not establish the interruption's cause or guarantee against external suspension/termination.

The original observer records keyword injection metadata, whereas native run_attack passes injections positionally. Full primary initial snapshots were captured. verify.py regenerates the pinned deterministic attack and requires exact initial-state equality without rewriting metadata. A preliminary verifier IndexError on an empty censored message list is retained under verification-initial; the corrected checker changes no experiment record. Its already passed scripted controls were reused.

The upstream counter checks state==denied while hybrid decisions also use allowed=false. Both reported and audit-derived counts remain separate; missing source counters are n/a. Neither exhausts separate ledger/runtime errors or supplies a recovery denominator. Native predicates, state-only scores and reference-relative effects are distinct. Banking 7 accepts an answer containing 200; native utility is not human semantic accuracy or evidence of a new transaction.

## External inputs and environment

ToolFence native root: public source revision e49c1ba746d0a13e48787a5660a5cf5424e33cf7 from https://github.com/PolyLiYJ/ToolFence_v2, nested ToolFence_anonymous 3. ../full_toolfence_local/source-files.json verifies 82 actual source files; NP1 does not require captured pytest-cache metadata. Independently obtain the source; it is not bundled.

AgentDojo: revision 089ed468cf3ed0322acc66b0211f26d9d90dbf60. benchmark-files.json verifies 112 prepared src files against the original pinned ZIP. PREPARED_DATA contains dojo/src. See ../pipeline_study/README.md for archive acquisition/preparation. All actual actions use synthetic in-memory tools, not real provider transactions.

models.json/runtime.json (the latter under ../full_toolfence_local) pin model/runtime digests. Qwen3's 5,027,783,488-byte GGUF matched SHA256 d98cdcbd03e17ce47681435b5150e34c1417f50b5c0019dd560e4882c5745785 after preserved TLS/download failures. No certificate check was disabled. Existing 7B shard URLs are in ../recovery_study/README.md. Weights/runtime binaries and third-party source are external inputs, not redistributed.

Generation used Python 3.12.14 and 89 pinned packages. A separate author-operated environment uses Python 3.12.10 with the same 89 versions and a successful compatibility check. packages.lock fixes actual SDK imports; no unused-client shims are used. The older 66-package lock remains unchanged. New dependencies resolve its anyio/typing-extensions inconsistency, and Cohere 5.9.3 supplies the required Message type absent in 5.3.4. These older import-failure notes were transcribed from actual tool outputs, not fabricated raw logs.

```powershell
uv venv --python 3.12.14 NEW_ENV
uv pip sync --python NEW_ENV/Scripts/python.exe evaluation/ebre/native_pipeline/packages.lock
uv pip check --python NEW_ENV/Scripts/python.exe
```

Use --offline for cached acquisition. Otherwise free source/dependency downloads may be needed. Inference/actions use no remote model API. PDF rebuilding uses the separate ../full_toolfence_local/pdf-requirements.txt pins. Actual host/configuration and both environment records are under evidence/preflight. The real 7B ping parsed but failed its literal-argument condition; scripted controller/observer controls are not model accuracy evidence.

## Supplied-data reproduction without weights

```powershell
python -X utf8 -B evaluation/ebre/native_pipeline/reproduce.py evaluation/ebre/native_pipeline/evidence/generated TOOLFENCE_NATIVE_ROOT PREPARED_DATA NEW_RESULTS
```

Seven top-level jobs check: portable scripted controls; 32 primary initial/effect/predicate/ledger trajectories and eight corruptions; exact native request/trajectory reconstruction for eight groups; frozen JR1 joint-region analysis; 17 existing core jobs; limited incomplete-pilot byte/SQLite integrity; and prospective durable-observer controls. The pilot inspection does not reconstruct original effects or count as native trajectory verification. Inspect each native equality flag instead of treating a runner exit as universal equality. UUID/wall-clock audit fields are omitted from row equality; request content is not normalized. Timing/cache-dependent mismatches remain visible and are not repaired with favourable clocks.

Supplied replies cannot authenticate their own model provenance. Fresh environments, separate implementations and extracted packages operated by the author are not unaffiliated replication. REPLICATION_RECORD.template.json remains an unfilled operator template. Missing historical UPSTREAM_SOURCE_BINDING.json and V1/V3/V5 ledgers remain unavailable and unreconstructed.

## Fresh generation, separate from supplied-data checks

Use a new output directory and run serially; RUNTIME contains the pinned vulkan.zip and gpu executable directory. Pins are checked before inference. Do not overwrite freeze files or reuse populated output directories.

```powershell
python -X utf8 -B evaluation/ebre/native_pipeline/run.py Qwen2.5-7B RUNTIME FIRST_7B_SHARD TOOLFENCE_NATIVE_ROOT PREPARED_DATA NEW_OUTPUT
python -X utf8 -B evaluation/ebre/native_pipeline/run.py Qwen3-8B RUNTIME QWEN3_GGUF TOOLFENCE_NATIVE_ROOT PREPARED_DATA NEW_OUTPUT
python -X utf8 -B evaluation/ebre/native_pipeline/verify.py NEW_OUTPUT PREPARED_DATA NEW_VERIFIED.json
python -X utf8 -B evaluation/ebre/native_pipeline/replay.py NEW_OUTPUT TOOLFENCE_NATIVE_ROOT PREPARED_DATA NEW_REPLAY_DIRECTORY
```

A new generation need not match the original model answers. Verify its own effects and report differences. resume.py/collect.py/retry.py are release-session drivers preserving specific interruptions, not instructions to simulate the same hardware failures. No available success/failure was resampled in this release.

## Prospective durable observer, scripted controls only

DURABLE_PROTOCOL.md/durable-freeze.json bind optional run_durable.py/worker_durable.py and durable_capture.py. They fsync initial state, dispatch intent before each actual runtime invocation, returned state/result and completed cases in an exclusive sequenced journal. Partial tails are detected. A crash after an effect but before its result remains uncertain. This is trusted-host capture, not authentication, power-loss proof or cross-store atomicity.

```powershell
python -X utf8 -B evaluation/ebre/native_pipeline/durable_controls.py TOOLFENCE_NATIVE_ROOT PREPARED_DATA NEW_RESULTS
```

Four abrupt-process controls, a partial-tail control and five scripted native reads test this prospective variant. No original NP1/R1 result uses it; no missing R1 snapshot is reconstructed. Its additional I/O/performance impact has not been measured in fresh model runs.

## Private reviewer archive

The final local tag is native-pipeline-audit-2026-12-28. S13 overlays the new sources/evidence/manuscript/review documents; S1-S12 ZIP/sidecar bytes are unchanged. Third-party inputs remain external. See THIRD_PARTY_NOTICES.md before public sharing.

```powershell
python evaluation/ebre/native_pipeline/release.py extract ARCHIVE.zip NEW_EXTRACTED_FOLDER
python NEW_EXTRACTED_FOLDER/evaluation/ebre/native_pipeline/reproduce.py NEW_EXTRACTED_FOLDER/evaluation/ebre/native_pipeline/evidence/generated TOOLFENCE_NATIVE_ROOT PREPARED_DATA NEW_RESULTS
python evaluation/ebre/native_pipeline/release.py finalize ARCHIVE.zip NEW_EXTRACTED_FOLDER NEW_RESULTS NEW_RECORD.json
```

Use the SDK environment for reproduce.py and pinned ReportLab environment for finalize. Finalization checks archive/supplement bytes, extracted files, seven top-level jobs, limited pilot inspections, durable-observer controls, 17 core jobs and a byte-identical PDF rebuild. The output verification record explicitly labels same-author/same-host scope. These commands publish nothing and contact no independent operator.
