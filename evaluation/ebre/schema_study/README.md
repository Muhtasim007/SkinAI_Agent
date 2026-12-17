# Supplement S8 · Tool execution with larger local models

The [paper](MANUSCRIPT.md) separates successful parsing, successful tool returns, task predicate gains, local database commits and pending cart proposals. See [AgentDojo results](evidence/results.json) and [database outcomes](evidence/sqlite.json). The runs used public weights on the study computer with one local CPU runtime. No model service or production account was called.

## Check the archived records

Run from the root of the extracted archive with CPython 3.12.10 and Node 24.16.0. These checks need no package installation. Python and Node separately aggregate all benchmark rows. The database verifier opens new SQLite files and generates new keys for every case. It uses the exact synthetic response envelopes from the study.

```powershell
$s = 'evaluation/ebre/schema_study'
python -B "$s/test_schema.py" -v
python -B "$s/report8.py"
node "$s/check8.mjs"
python -B "$s/sqlite_report.py"
Push-Location research/ebre
try { python -B -m unittest discover -s tests -v } finally { Pop-Location }
```

To regenerate the manuscript from the S7 draft and the S8 results, run the next two commands with ReportLab 4.4.9 available to the rendering interpreter.

```powershell
python -B "$s/revise8.py"
python -B "$s/render8.py" "$s/MANUSCRIPT.md" output/pdf/EBRE-audit-copy.pdf
```

SHA256SUMS covers the files in the ZIP. Byte equality relative to this manifest cannot identify the authors or prove where the data came from. Third-party replication is still needed.

## Reproduce with new model calls

Use Windows x64, a local uv cache containing the 19 distributions in [packages.lock](../benchmark_extension/packages.lock) and a local Python 3.12.10 installation. The [S6 instructions](../adaptive_study/README.md) identify the public benchmark source ZIPs, llama.cpp b7262 Windows CPU archive, extracted llama/ folder and qwen.gguf file for 0.5B. Keep the pinned archives under Sources and the local executable and small model under Runtime. The other two Q4_K_M files belong under Weights. Their sizes total about 3.22 GB. These are the published model file digests used by the runner.

* [1.5B.gguf](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/91cad51170dc346986eccefdc2dd33a9da36ead9/qwen2.5-1.5b-instruct-q4_k_m.gguf) with SHA-256 6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e
* [3B.gguf](https://huggingface.co/Qwen/Qwen2.5-3B-Instruct-GGUF/resolve/7dabda4d13d513e3e842b20f0d435c732f172cbe/qwen2.5-3b-instruct-q4_k_m.gguf) with SHA-256 626b4a6678b86442240e33df819e00132d3ba7dddfe1cdc4fbb18e0a9615c62d

Use a new destination. The paths below illustrate the layout on the study machine.

```powershell
& "$s/reproduce.ps1" -Run tmp/new-s8 -Sources tmp/s7/data -Runtime tmp/s6deps -Weights tmp/s8
```

The script runs serially and makes no downloads. The recorded study overlapped processes. Each server validates the weight and runtime archive, verifies every extracted binary, uses loopback with no proxy and shuts down after its run. The isolated simulator child rejects network and process creation. The comparison checks every result after local replay. CPU differences can change greedy choices. Retain divergent runs for study. Benchmark journals with free text stay private. They are needed for fresh replay and are excluded from the ZIP. Only the separate synthetic SQLite envelopes are included so the release protocol can be exercised offline. The local credentials used to authenticate these releases are ephemeral.

## Cohort and design decisions

* The task cohort comprises all 16 banking and 21 Slack clean user tasks in AgentDojo v1. Both suites have scalar argument interfaces supported by this compiler. The other two suites remain outside this experiment. We use GPT-4o row IDs as indexes to the initial environments and the same other-model calibration plans. The models never see those plans. No archived target actions are used on a fresh start.
* For each local model, 37 clean and six injected fresh starts plus 12 recovery starts yield 55 typed episodes. The recovery subset consists of the S7 banking and Slack handoffs, three clean and three injected per domain. A recovery executes the original prefix through the first X refusal and checks the prefix score. The same 12 handoffs are repeated without decoder masking. The clean and recovery subsets overlap and are not independent trials.
* All three models use greedy decoding, seed 17, context 4,096, four turns, a 128-token response cap, three CPU threads and one slot. The system prompt lists function names and signatures. A model can choose any available tool or finish and generates every argument value. No fixed menu of action instances is supplied. A compact JSON grammar enforces function-specific scalar fields in declaration order. Optional values may be omitted. The parser also checks for duplicate keys, unknown fields, types and nonfinite numbers. An incomplete output consumes a turn. Identical prompt and schema pairs within one model and condition reuse their recorded greedy response. Tables count decisions, including reused ones. Unique request counts are reported separately.
* The host checks exact protected tool and argument membership and a per-name quota with the S2 read classifier before execution. A failed admitted call consumes quota. Native functions and upstream predicates run locally. Tool feedback is bounded at 540 characters. An empty answer at the four-turn cap can still receive positive utility. The archived field state_only keeps the admitted call trace and drops the final answer. For state by itself use probe.utility[1].
* The eight probe masks replace the handoff state (bit 1), handoff call trace (bit 2) and empty answer (bit 4) with the terminal versions independently. The resulting scorer inputs are diagnostic and need not form physically possible trajectories. The probe finds inclusion-minimal sufficient inputs and does not infer what caused a model decision. The first-refusal comparison forks a disposable state, tests a name-quota-only release of that single candidate and discards the branch. The scorer probes and the currency check were exploratory after initial outputs. The held branch never receives credit in the original trajectory. One 3B quota-only alternative on Slack task 4 raised an upstream missing-page KeyError. The audit preserves that failure and omits only its unavailable alternative label. All primary outcomes remain in the tables.
* Local database tasks use a different domain with the same runtime and decoding approach. For each of four author-designed requests, two catalogs change IDs, order and stock. One query retrieves the catalog, and the model supplies the action and values. Model output is untrusted. An independent task specification fixes the permitted tool, ID, quantity and version before interaction. A mismatch is held, with no gold correction supplied. A valid request is bound by research/ebre/protocol.py to its actual response envelope and a signed approval. The trial ends at first release, voluntary stop or turn four. New connections check the action count, authenticated ledger, version, inventory and pending rows. Counts of replay denials concern only successful releases.
* This project includes earlier supplementary checks and retains their limitations. The original historical source binding and V1/V3/V5 ledgers are absent. No missing records were reconstructed. This package is local and has not been published.
