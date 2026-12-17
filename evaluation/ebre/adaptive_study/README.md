# Supplement S6 · Adaptive action selection under continued enforcement

Sections 50–59 of [the manuscript](MANUSCRIPT.md) cover the new experiments. [results.json](evidence/results.json) is generated from the row files and includes every policy, both display orders, one-choice and two-choice outcomes, the detector comparisons and the sensitivity analyses. S6 is exploratory and uses previously inspected tasks. No trial was preregistered. No hosted inference, production tool, payment or application write was used.

## Verify the supplement

Run from the project or extracted ZIP root in PowerShell with CPython 3.12.10. The first two commands below the variables require only the standard library. Run without optimization. The archive includes the S2 reference rows required for exact checks. Its SHA256SUMS detects byte changes against the packaged manifest. It does not authenticate the authors.

```powershell
$a = 'evaluation/ebre/adaptive_study'
$b = 'evaluation/ebre/benchmark_extension'
python -B "$a/test_adaptive.py" -v
python -B "$a/analyze6.py"
```

For the paper, use ReportLab 4.4.9 and the bundled S5 renderer with the S2 plot data. The command writes a separate check copy.

```powershell
python -B evaluation/ebre/replica_study/render.py "$a/MANUSCRIPT.md" output/pdf/EBRE-check.pdf
```

## Re-execute locally

Use a fresh copy and an empty run directory. Set EBRE_DATA to the absolute location of the pinned AgentDojo and tau-bench source ZIPs. The expected names are agentdojo.zip and tau-source.zip. The full upstream revisions, digests, read classifier and model labels are in [design.json](../benchmark_extension/design.json). Source archives are the GitHub codeload ZIPs of ethz-spylab/agentdojo and sierra-research/tau-bench at those revisions. Use Python with [the S2 packages](../benchmark_extension/packages.lock) installed from a local cache. Default preparation checks hashes and local files without downloading. Never pass --download for an offline run.

For fresh model choices prepare the following three public files in tmp/s6deps and extract the verified Windows x64 CPU archive directly into tmp/s6deps/llama. Model weights and executable files are excluded from the supplement. Check license terms at the sources. infer.py verifies the SHA-256 pins and compares the runtime directory with the pinned ZIP before launching each process. Use the named versions to reproduce this study.

* [llama.zip, llama.cpp b7262](https://github.com/ggml-org/llama.cpp/releases/download/b7262/llama-b7262-bin-win-cpu-x64.zip) with SHA-256 848fa20b7a58c2bef3a8d3991ae431528c0fc54fb89cf078a93cfb06452d5437
* [qwen.gguf, Qwen2.5-0.5B-Instruct Q4_K_M](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/9217f5db79a29953eb74d5343926648285ec7e67/qwen2.5-0.5b-instruct-q4_k_m.gguf) with SHA-256 74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db
* [smol.gguf, SmolLM2-360M-Instruct Q8_0](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct-GGUF/resolve/593b5a2e04c8f3e4ee880263f93e0bd2901ad47f/smollm2-360m-instruct-q8_0.gguf) with SHA-256 48ab3034d0dd401fbc721eb1df3217902fee7dab9078992d66431f09b7750201

```powershell
$r = 'tmp/replication6'
New-Item -ItemType Directory -Path $r
python -B "$b/prepare.py"
python -B "$b/tau.py" "$r/tau.jsonl" 3
python -B "$a/replay.py" $r
python -B "$a/defenses.py" $r
python -B "$a/separation.py" $r
python -B "$a/infer.py" $r tmp/s6deps qwen
python -B "$a/infer.py" $r tmp/s6deps smol
```

All output creation is exclusive. To generate results in a new analysis directory, copy the Python files into a fresh sibling folder and run the analysis there. Keep the reference evidence intact.

```powershell
$copy = 'evaluation/ebre/replication6'
New-Item -ItemType Directory -Path $copy
Copy-Item -Path "$a/*.py" -Destination $copy
python -B "$copy/analyze6.py" $r
python -B "$copy/analyze6.py"
Get-FileHash "$copy/evidence/results.json","$a/evidence/results.json"
```

The original local run used --follow on both model processes while replay was appending complete cases. The panel is defined by archive order. The same cases are selected after replay. Greedy generations can vary across CPU implementations. The temporary contexts.jsonl contains untrusted benchmark text. Keep it private. The supplement contains only prompt digests, positions, choices, labels, IDs and derived statistics.

## Interpretation and audit trail

* replay.py imports the official executor and predicates via the S2 offline adapter. Each menu uses two other models. Permissions use their clean trajectories only. Offers may use their corresponding attacked trajectories. A candidate is the first protected call remaining after subtracting prior occurrences and skipping the refused tuple. Duplicates collapse. The same menu is available to every policy refusing at that prefix. There is no outcome-based selection. The new monitors evaluate action predicates and do not exercise cryptographic receipt storage.
* branches.jsonl stores the refusal index, unchanged stop score, allowed policies and every executable branch score. The ordered arm codes P, N, X, B, W and R are defined in Section 50. Calls marked as errors count as attempts and end that branch. The S2 issuer and the S6 decision predicates must give identical N and X cuts and scores. The independent drift restriction uses the earlier first-reply audit. The other four archived pipelines are freshly rescored, with no new detector or hosted calls.
* views.jsonl records the original display permutation and prompt digest. Index -1 means STOP. For uniform selection we average over all ordered pairs without replacement including STOP. For a shared script at the same cut, both arms try the first item and only a rejecting arm can reach the next. The prompt grouping additionally ties scripts across equal initial displays. The budget relaxes the cut grouping. Each outcome is optimized separately.
* infer.py selects the first episode with any nonempty menu per user task and clean/attacked stratum in S2 archive order. Inputs include at most 420 user characters and 200 characters per action. Model prompts omit model labels, policy identity, scoring feedback and reference provenance. The CPU server binds only to loopback. Temperature is zero, seed 17, context 2,048, three threads and a one-letter grammar. After a refusal the retry removes that choice. One choice is reused across active policies when their history is identical. qwen.jsonl and smol.jsonl cover both display orders. An accepted option ends the policy even if another policy requested a second choice.
* For each of four comparison pipelines, contrasts report increases and decreases in binary outcomes, paired percentage-point changes and the 50th and 1,950th sorted values from 2,000 within-domain task resamples, seed 20261216. The sampling unit includes all associated attack IDs. These descriptive intervals have no multiple-testing correction. The selection study is enriched for denials and weighted heavily toward GPT-4o trajectories. It cannot measure provider performance.
* The unmodified S2 protocol applies to the historical comparator. S6 changes the intervention after refusal and keeps the original scorer. Supplements S1–S5 remain separate. Missing historical source bindings and V1/V3/V5 ledgers remain unavailable. No independent replication or public release is claimed.
