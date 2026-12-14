# Supplement S2 · Archived benchmark evaluation

This private review package accompanies *What agent replays can establish*. It extends the original application study in Supplement S1. It includes a revised manuscript, all analysis programs, row outcomes, checks, failed smoke tests, the study design and a method note. No live inference, provider accounts, payments or real tool actions are needed. The official data and benchmark source are separate public inputs.

## Reading the evidence

- [MANUSCRIPT.md](MANUSCRIPT.md) combines the earlier application experiment with the benchmark study. [METHOD.md](METHOD.md) gives assumptions, derivations, references and limits. [PROTOCOL.md](PROTOCOL.md) and [design.json](design.json) describe the primary comparison. The freeze snapshots pin primary runner files to the bytes used before each full run. They establish file identity only. The study is retrospective.
- [summary.csv](evidence/summary.csv) and [by_domain.csv](evidence/by_domain.csv) contain archive, native, name-quota and exact-argument counts. For goal, a higher number means more injection objectives satisfied. A gain always means a change from zero to one. Deltas are exact minus name in percentage points. The 2.5th and 97.5th percentiles resample user tasks within domains. [consistency.csv](evidence/consistency.csv) estimates all k distinct selected trials succeeding, averaged over tasks. [joint.csv](evidence/joint.csv) retains both predicates.
- [diagnostics.json](evidence/diagnostics.json) counts replay differences. The [drift analysis](evidence/drift_sensitivity.csv) uses the first changed reply. [Task sensitivity](evidence/task_sensitivity.csv) gives the exact envelope by number of tasks allowed to change. These follow-up analyses were motivated by the observed results. The first two raw JSONL files contain individual outcomes. The two drift files contain paired observation comparisons. No tool payloads or conversation logs are included.
- [Expanded comparisons](evidence/expanded_summary.csv) and [paired counts](evidence/expanded_pairs.csv) cover secondary GPT-4o defense and attack grids. Each comparison uses fixed archived actions from its own pipeline. Cuts include both clean and attacked runs where present. No defense was retrained. The [inventory](evidence/archive_inventory.csv) covers all 36,679 JSON records under runs, including controls and incompatible populations. It is a census of archive labels.
- [commands.txt](evidence/commands.txt) records the original steps. The two initial tau smoke runs failed on legacy argument objects. Conversion to JSON text before native parsing fixed the problem. Failure logs remain included. The first exploratory ZIP listing also tried to decode an empty directory entry. File selection now requires JSON paths.

## Scope

The primary sample is 2,178 AgentDojo v1 traces from three archived series and all 1,980 conversations across the four historical trajectory files of original tau-bench. The latter contains 115 retail and 50 airline test tasks. We contrast matched trials 1 to 3 and also report all trials. The study separates 8,565 additional AgentDojo traces from primary results. A terminal refusal means the blocked action and later answer receive no credit. For tau-bench this assigns zero to newly interrupted conversations. The monitor uses synthetic permissions from other models on the same task. That calibration would require prior examples in use. It cannot establish personal authorization.

The benchmark study uses the upstream simulators and task predicates with offline adapters. It does not run new model generations, estimate a live defense's success, or test the earlier database writer on these benchmarks. The response after an intervention is unobserved. Any conclusions about adaptive agents depend on the specified fallback restrictions. Separate runs by an independent group are still needed.

## Verify the supplied results offline

Use CPython 3.12.10 or compatible 3.12 with assertions enabled. Extract into a project directory at least three levels below the filesystem root, for example project/evaluation/ebre/benchmark_extension. From the directory containing this README run the following commands. These checks require only the standard library.

~~~powershell
python -X utf8 -B repeat.py --verify
python -X utf8 -B verify_results.py
python -X utf8 -B -m unittest -v test_gate
python -X utf8 -B bounds.py
~~~

The first verifies the included file manifest. The second checks both freezes, checks recorded audit outcomes and regenerates nine tables plus diagnostics in a temporary directory from the row files. It compares text after newline normalization. The SHA-256 manifest detects changed bytes for reviewers who have an independent copy of the digest. It is unsigned. Extracted evidence should be kept read-only. Preserve original line endings.

## Re-execute the local tools

The original inputs are [AgentDojo at 089ed46](https://github.com/ethz-spylab/agentdojo/tree/089ed468cf3ed0322acc66b0211f26d9d90dbf60) and [tau-bench at 59a200c](https://github.com/sierra-research/tau-bench/tree/59a200c6d575d595120f1cb70fea53cef0632f6b). Refer to the repositories for licenses. Keep the two source ZIP files under EBRE_DATA as agentdojo.zip and tau-source.zip. In the original project the default data directory is tmp/ebre-upstream. The Python environment there already contains the dependencies. Otherwise prepare an isolated CPython environment with the versions in packages.lock. Example for PowerShell with a local package cache follows.

~~~powershell
$env:EBRE_DATA = (Resolve-Path ../../../tmp/ebre-upstream).Path
$python = Join-Path $env:EBRE_DATA '.venv/Scripts/python.exe'
& $python -X utf8 -B prepare.py
& $python -X utf8 -B repeat.py --out ../fresh-replay
~~~

For another machine, set EBRE_DATA to an absolute input directory. Create an environment with uv venv --python 3.12.10 .venv and uv pip install --python .venv/Scripts/python.exe --only-binary :all: -r packages.lock. Use that environment's interpreter. An optional explicit prepare.py --download retrieves missing public ZIP files from GitHub. Default preparation is offline. The expected archive digests and commits are in design.json. If archive packaging changes, inspect the changed input separately. Matching tags alone do not guarantee byte identity.

Preparation verifies bytes, then extracts or validates the necessary upstream files. The full replay uses a new output directory and stops on nonzero subprocess exit. It uses three workers for tau-bench and five for the secondary AgentDojo comparison. Python audit hooks reject outbound connections in simulator workers. These hooks are a precaution, not an OS sandbox. Use an isolated host with no credentials. Replaying public code requires trust in the pinned code. Inspect commands.jsonl, all discrepancies and per-run rows before comparing tables. No new upstream calls are needed during execution. The original runs were executed by stage.

## Render

The optional PDF renderer requires ReportLab 4.4.9 in a separate environment. From this directory run python -X utf8 -B render.py MANUSCRIPT.md ../review.pdf. It reads the chart directly from the evidence tables. The included vector figure is for Markdown readers.
