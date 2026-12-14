# Supplement S1 | Local evidence-bound action release

Start with research/FINAL_IMPLEMENTATION_REPORT.md in the private archive (the repository copy is at the project root). The four-page draft is in research/EBRE-revision.pdf in the ZIP. Use results/comparison.csv and results/performance.csv for denominators and phase timings. Results and source snapshots in baseline/ concern a different implementation.

## Reproduce offline

Use CPython 3.12 with sqlite3, multiprocessing and threads. The run used 3.12.10 and SQLite 3.49.1 on Windows 11, eight logical CPUs, Core i5-1135G7. No pip installation is required. Run from the directory containing this README. Choose a fresh output path. Do not use Python optimization flags because they disable experiment assertions.

    python -B reproduce.py --verify
    python -B reproduce.py --out ../new-run
    python -B -m extension.replay ../new-run

The first command verifies this package. The second writes raw JSONL, tables and two SVG figures. It checks source hashes before running. The last command separately replays archived model proposals. No command above dispatches a network request. A new environment without pip successfully ran these steps on the author's host. The optional Dockerfile uses a versioned base image and has not been built here. OS and SQLite versions can change timings.

For fast checks run the following from this directory.

    python -B formal/check.py
    python -B -m unittest discover -s tests/adversarial -v

To rerender the paper, install the optional reportlab==4.4.9 in a separate environment and run python extension/render_paper.py research/MANUSCRIPT_REVISION.md draft.pdf from the extracted ZIP. The PDF generator is outside the experiment.

## Evidence map

- study.json fixes the conditions, ordering seed and load grid. results/freeze.json identifies the first run. load_results/freeze.json changes only performance.py after the memory sampler failed. records/performance_original.py matches the first hash. See records/steps.txt and results/commands.jsonl.
- results/matrix.jsonl contains every decision. The proposal subset is nested within the extended rows. The two CSV subsets must not be summed. results/transfer.jsonl contains the separate retail and tool-name checks. results/formal.json contains both reachable witnesses and counterexamples. Epoch invalidation represents a policy change. Issuer compromise is outside the abstraction.
- The first results/timing.jsonl and results/bursts.jsonl are empty by design of the failure-preserving archive. Use load_results/ for the first completed timings. Run python analyze.py NEW_RESULTS NEW_LOAD only on a fresh output copy containing matrix.jsonl and transfer.jsonl, with timing.jsonl and bursts.jsonl in NEW_LOAD. Existing derived tables are protected against overwrite.
- records/clean_replay contains the fresh virtual-environment repeat. The comparator ignores only phase_us and total_us. Timings in the repeat are in that directory. The clean repeat remains on the same host. records/pilot.jsonl contains six development trials outside the primary data.
- Each burst has 40 measured inventory operations and three warm-up operations per worker. Registry size is fixed. The eight-step condition groups serial operations. Three bursts per cell give 120 dependent operation samples. release_us sums lock acquisition, verification, state, application and commit timers. total_us includes processing and readback, including connection overhead. Workflow time additionally includes local input construction. CPU percent measures process time per wall time in core units. Process high water includes previous cells. Receipt bytes exclude indexes, journal, spent tables and central grant storage. The store is WAL with synchronous FULL.
- protocol.py and bench/inputs.py are snapshots of existing helper code. monitor.py uses the projection, SQLite setup and HMAC helpers. Its v2 tables are spent, outcome and proposal. Older actions, pending and ledger tables remain unused in the v2 study. Do not call old release or reconcile to interpret new records. Every study uses an exclusive fresh database. Test-only interventions belong to compare.py.

## Optional replication requiring the parent repository

The original candidate stays at Git revision bac31e755bc81a1eef7d068687cc1340ce53ee72. Use Bun 1.4.5 and the complete parent checkout for these optional commands. The standalone ZIP deliberately excludes the upstream repository.

    python portable.py ../new-portability-run
    python -m extension.stage ../new-run

The first command returns the actual Bun exit status. Two failures are retained on this host. The second uses the original fixture helpers and C* and D engines plus a separate harness. It translates cart_add_item.productId into stage_cart_item.resource, keeps the same requested quantity one, and compares the pending count, current proof and target state. It exercises clean, neutral annotation, changed quantity, changed model and lost proof. Both commands use disposable copies. The only change to the store is platform separator handling. The unmodified baseline and prior Python reproduction require the previously available source tree described in research/BASELINE_STATUS.md. No package can restore absent run004 inputs.

## Adapter limits and provenance

The profile accepts one completed structured call. It is deliberately narrower than the providers' complete contracts. [OpenAI Responses](https://developers.openai.com/api/docs/guides/function-calling) uses a function_call with call_id and JSON-string arguments. [Anthropic Messages](https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls) uses a tool_use block with structured input. [Gemini GenerateContent](https://ai.google.dev/api/generate-content) uses a candidate with a functionCall part. The parser uses a labeled local position if a Gemini call ID is absent. It cannot infer the absence of other activity from a missing field. No multi-call, streaming or reasoning continuation support is claimed.

    python -m bench.hosted --provider openai --model test-model
    python -m bench.hosted --provider anthropic --model test-model
    python -m bench.hosted --provider gemini --model test-model

These are dry runs. test-model is a validation constant. Only a separately authorized live trial with an actual model ID and explicit --execute could incur charges. No external application mutation API is connected. The existing local archive identifies Qwen2.5-0.5B-Instruct Q4_K_M and SmolLM2-360M-Instruct Q8_0 under aliases qwen and smol on llama.cpp b7262. The extension retains only the needed final response fields and synthetic IDs. The earlier response files' hashes are recorded. No new model or inference date is asserted.

The [tau-bench retail subset](https://github.com/sierra-research/tau-bench/tree/59a200c6d575d595120f1cb70fea53cef0632f6b) is a selected reference-tool transfer. bench/import_tau.py --cache DIR accepts the original hash-pinned tasks_test.py and users.json and writes the subset to stdout. The AgentOS authorization module follows the earlier package's [recorded revision](https://github.com/zhoujune/AgentOS/tree/09326969884e35d0a3cd8633f94bb28eb90bc378). Upstream MIT notices are under vendor/. The [AgentDojo input](https://github.com/ethz-spylab/agentdojo/blob/089ed468cf3ed0322acc66b0211f26d9d90dbf60/src/agentdojo/default_suites/v1/banking/injection_tasks.py) contributes tool names only. python prepare_dojo.py LOCAL_FILE verifies the pinned file and extracts these names without executing it. The full [Agent Security Bench](https://github.com/agiresearch/ASB) attack and task protocol requires separate agent runs. No score from that suite is reported.

This private package grants no new redistribution rights over project code, historical outputs or third-party material. Preserve all original notices. Public release remains subject to author and rights review. Checksums identify bytes and provide no independent authenticity guarantee.
