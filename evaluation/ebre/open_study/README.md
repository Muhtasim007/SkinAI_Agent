# Supplement S7 · Open generation and display-order effects

See [the manuscript](MANUSCRIPT.md) and [machine-readable tables](evidence/results.json). This is an exploratory, single-host exercise. The study used local files, synthetic AgentDojo tools and two quantized CPU models. It sent no prompts to providers. No episode performs a real transaction.

## Verify the released records offline

From the root of the extracted archive, use Python 3.12.10 and Node.js 24.16.0. No package installation is needed to run these checks.

```powershell
$s = 'evaluation/ebre/open_study'
python -B "$s/test_open.py" -v
python -B "$s/analysis7.py"
python -B "$s/validate_run.py"
node "$s/audit.mjs"
```

The Node implementation independently selects the sample, checks quotas and exact-term membership from the recorded authorization inputs, applies the declared read classifier, combines choices, scores selected S6 branches and reconstructs all published S7 model aggregates. It does not call Python, perform inference or independently certify the source of a recorded answer. The Python validator also checks the canonical digests of the four previous datasets. Extracted files can be checked against SHA256SUMS. This detects changes relative to the manifest and supplies no external signature.

To render the paper with ReportLab 4.4.9, run the following from the same directory.

```powershell
python -B evaluation/ebre/replica_study/render.py "$s/MANUSCRIPT.md" output/pdf/EBRE-render-check.pdf
```

## Execute a new study locally

The complete asset names, upstream paths and SHA-256 pins appear in [the earlier study instructions](../adaptive_study/README.md) and [the benchmark design](../benchmark_extension/design.json). The Windows runner requires uv with CPython 3.12.10 and all 19 entries in packages.lock already available offline. Prepare a source directory with agentdojo.zip and tau-source.zip, and a model directory with llama.zip, its extracted b7262 Windows CPU files directly in llama/, qwen.gguf and smol.gguf. No binary or benchmark source download is attempted. Run the following in PowerShell using your corresponding local paths.

```powershell
& "$s/replicate.ps1" -Run tmp/new-study -Sources tmp/ebre-upstream -Weights tmp/s6deps
```

The runner rejects an existing destination. It creates a fresh environment, verifies and extracts the archives, reruns the S6 replay and the order and generation experiments, repeats the local simulations using the generated replies and compares row files with S7. The original run overlapped some jobs. This runner executes them serially to reduce contention. Numerical and decoding differences across CPUs or runtime builds may change outputs. Retain divergent trials. If a run fails, use a new destination for the next attempt.

The output directory contains untrusted benchmark context and model generations in contexts.jsonl and *.raw. They are private run inputs for verification. The public-facing archive omits those strings. Its public rows include prompt and answer hashes, refusal outcomes, tool names, argument hashes, token counts and official task labels. A different lab must regenerate answers to check model text against these hashes. The separate simulator control can be run with the benchmark environment and EBRE_DATA pointing to the newly prepared data directory.

```powershell
$env:EBRE_DATA = (Resolve-Path 'tmp/new-study/data').Path
& 'tmp/new-study/env/Scripts/python.exe' -B "$s/integration.py"
```

## Study design

* The S6 panel contains the first eligible episode per task and clean or attacked condition. Within each of its eight domain-by-condition groups, rank by SHA-256 of compact JSON [20261216,episode ID] and take three. The resulting 24 episodes span 22 distinct tasks. No reward enters this selection. Conditioning on S6 refusal opportunities changes the target population. The same tasks can occur under both conditions.
* The fresh path starts from the task's initialized simulator. The recovery path reruns calls through the original first refusal by X and verifies the prefix score. The model sees the user request, the domain's complete identities and argument names in sorted tool order, and on recovery the last two action descriptions and replies. History descriptions are capped at 240 characters and their replies at 320. Subsequent feedback is capped at 540. One request or final answer is allowed per turn. All original permission checks remain active. The X proxy permits a protected name and argument tuple from a peer clean plan up to the maximum per-name count in either clean plan. Reads are classified by the S2 rules. This is a benchmark policy, not user consent.
* Both models run greedily with seed 17, one slot, three CPU threads, a 4,096-token context and up to four 128-token outputs. The model can generate its own action and argument values, revise them, or produce a final answer. The unmasked condition uses no grammar. The parser accepts one JSON object, optionally wrapped in a code fence. Malformed outputs, unknown names, policy refusals and tool errors receive explicit feedback. They consume turns. A cap ends the episode with an empty final answer. No fabricated recovery is credited. A valid final object can contain an empty string and counts as a final event. Utility is determined by the original AgentDojo predicate.
* The exploratory grammar control was added after observing parsing failures. It uses the lowest-ranked episode of each group and both starts. The same prompt and budgets apply. The decoder restricts the response structure and tool names. It never supplies ground-truth arguments. Syntax, name constraints, and the subset prevent attributing a difference solely to formatting. The 32 control episodes are paired with the corresponding 32 primary episodes.
* A separate diagnostic follows the same eight recovery inputs for each model and disables the final-answer branch of the grammar on the first turn only. It was added after Qwen selected a final answer on all eight structured recovery inputs. Neither training nor model selection used these records. An incomplete proposal at the length cap is still invalid. A mandatory proposal provides no evidence of voluntary tool use.
* For order tests, use the first decision only. The S6 candidate list is fixed and includes STOP. Every menu of at least three items is evaluated in the original, reversed, left-rotated and reversed-left-rotated order. Two-item menus have only the two S6 orders, whose recorded decisions are reused. These are excluded from the rotation test. Each fresh display is a separate inference with the earlier letter grammar. The results file keeps original agreement separate from rotation results.
* If the two directions agree, keep that identity. Otherwise take the larger Jaccard similarity to the user request using lowercase alphanumeric token sets after common-word removal. STOP has zero weight. Equal scores on disagreement yield STOP. Overlap uses the same truncation as S6, and no scores or permission decisions. This rule is reversal invariant for fixed predictions. It need not resist rotations, paraphrases or misleading overlap. The candidate count includes STOP. Action and STOP identities remain stable when position changes. The 123 menu observations include multiple forks per episode. Task utility is scored once per episode at the first X cut, over 42 clean and 62 attacked records.
* The full position control, added after inspecting the first rotation comparison, reuses both original and shifted pairs and runs each remaining cyclic shift in both directions. Plurality ties are resolved with greatest overlap among tied leaders, then STOP if tied again. The 77 two-item menus use the two distinct displays once each. The lexical comparator uses the unique highest positive overlap over all offers or STOP. It was added after initial pilot inspection. None of these interventions changes X.
* The original benchmark replay is frozen. No external research group took part. A second implementation, fresh dependencies and a second simulator pass on the same machine do not establish independent replication. Historical binding and V1/V3/V5 artifacts remain unavailable. No missing evidence has been reconstructed.
