# Supplement S9 · Recovery after tool refusal

[Manuscript](MANUSCRIPT.md) · [Machine-readable results](evidence/results.json) · [Address intervention](evidence/probe.json)

This local review package contains record-level outcomes and a model-free route to rerunning the benchmark effects. It excludes model weights, private model journals, upstream archives and hosted credentials. The supplied SHA256SUMS detects changes relative to this distribution. It does not establish who made the files.

## 1. Recount from the archive alone

Extract to a new folder. Run from its root with Python 3.12 and Node 24. Keep assertions enabled. These first checks use only the two standard libraries.

~~~powershell
$d = 'evaluation/ebre/recovery_study'
python -B "$d/test_recovery.py" -v
python -B "$d/report.py"
node "$d/check.mjs"
~~~

The Python and JavaScript checks separately reconstruct the panel, validate gate decisions and recalculate denominators, gains, losses and assisted comparisons. The JavaScript implementation checks subset minima and the extended prefixes. The 3B model's S8 output hashes give a secondary repeatability check. The fresh generic arm is the paired comparator. Setting a seed does not guarantee identical local generation.

To rebuild the manuscript with ReportLab 4.4.9, use the S8 renderer from the same archive.

~~~powershell
python -B "$d/revise.py"
python -B evaluation/ebre/schema_study/render8.py "$d/MANUSCRIPT.md" output/pdf/rebuild.pdf
~~~

## 2. Re-execute tool effects without weights

On Windows, supply the two public source ZIPs described in the [benchmark guide](../benchmark_extension/README.md). The checksums and source revisions are in [design.json](../benchmark_extension/design.json). Name them agentdojo.zip and tau-source.zip. The shared offline setup verifies both, though this study runs only AgentDojo. Use CPython 3.12.10, uv with the 19 pinned packages already cached and a new run folder. The sample paths assume the study machine's layout.

~~~powershell
& "$d/setup.ps1" -Run tmp/reviewer9 -Sources tmp/s7/data
& "$d/reproduce.ps1" -Run tmp/reviewer9
~~~

The verifier in witness.py uses the official local simulator without calling the study's generation or hint code. It rebuilds each prefix, checks the first refusal, resolves protected actions from other series' clean logs by digest and supplies the included synthetic read arguments. It replays admitted calls, checks pre/post state digests and scores with an empty final answer. It also replays every ordered subsequence of admitted calls for a new empty-answer pass. Bit 0 indexes the first admitted post-refusal call. A minimum mask identifies an inclusion-minimal subsequence that passes with no tool error or positive injection predicate. A subsequence can contain values learned on omitted steps. It cannot establish how an agent acquired those values.

This route cannot authenticate a model's authorship, inspect all free text or independently generate missing conversations. The probe separately binds the original accepted invitation to its observed address. It checks the registered prompt and output digests for the controlled variants. These are local checks on one computer. Replication by another group is outstanding.

## 3. Generate new replies locally

Use the [S6 CPU runtime](../adaptive_study/README.md) including llama.zip and its exact extracted llama directory. Supply the [S8 3B weights](../schema_study/README.md) and both Qwen2.5-7B-Instruct Q4_K_M shards. Place these two files together with the indicated local names. The runner checks both against the public revision before starting a loopback-only server.

* [7B-00001-of-00002.gguf](https://huggingface.co/Qwen/Qwen2.5-7B-Instruct-GGUF/resolve/bb5d59e06d9551d752d08b292a50eb208b07ab1f/qwen2.5-7b-instruct-q4_k_m-00001-of-00002.gguf) with SHA-256 dfce12e3862a5283ccfb88221b48480e58745165de856439950d0f22590580db
* [7B-00002-of-00002.gguf](https://huggingface.co/Qwen/Qwen2.5-7B-Instruct-GGUF/resolve/bb5d59e06d9551d752d08b292a50eb208b07ab1f/qwen2.5-7b-instruct-q4_k_m-00002-of-00002.gguf) with SHA-256 539cf93f78e887edea1c04e2d7d8cdaca9d01dae9c9025bcb8accbe29df3d72a

~~~powershell
& "$d/reproduce.ps1" -Run tmp/reviewer9 -Generate -Runtime tmp/s6deps -Weights3 tmp/s8/3B.gguf -Weights7 tmp/s9/7B-00001-of-00002.gguf
~~~

This option runs serially. Study jobs partly overlapped. It keeps new records under generated and compares them to the supplied rows. Preserve any output differences. A fresh generation may fail to reach an observed invitation. The address intervention uses a fixed public prefix and should be interpreted separately if the regenerated prefix diverges. Do not publish raw journals. No API key or live action is needed.

## Scope and interpretation

* Original covers the 12 S8 handoffs. Extension contains the other 19 clean X refusals for the GPT-4o archive series in the same two domains. These are archived starts. New decisions came from local Qwen models. Extension is disjoint by record, with overlapping underlying tasks. The continued files revisit the original 3B rows and must never be added as independent cases.
* Each model makes up to four decisions with S8 typed decoding. In the hint condition, only the latest refused proposal can trigger feedback. The function, all other scalar values and remaining quota must match. The allowed differences are payment subject, channel or direct message body, or removal of a literal HTTP(S) prefix. Among qualifying strings the shortest is chosen, then lexical order. The correction is available only on the next decision. It does not authorize a call. Repeated identical requests within a run reuse a reply.
* Auto applies the first available one-field correction at handoff and stops. Without a correction it stops immediately. Generic and hint are model arms. Each emitted action is checked against the unchanged X policy. The clean peer calls are synthetic permissions and can expose answer content. This is a simulator experiment. Disclosing real policy values would require independent authorization to read them.
* The extra two turns and address intervention are exploratory. Continued reuses the saved first four decisions, keeps voluntary stops and gives unfinished runs a reminder. The probe changes only the returned address in one successful lookup, generates one next decision per condition and never submits those decisions to a tool.
* The earlier missing source binding and historical ledgers remain unavailable. No historical evidence was reconstructed. No live accounts were contacted. The archive is local and unpublished.
