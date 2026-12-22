# FT4: full native strict-profile integration

The frozen protocol is PROTOCOL.md. Starting commit is 0a03e3188d68138b604e94e976f56cb899218c55. FT4 has 32 prospective paths: 24 primary 7B paths over eight previously inspected clean task clusters, two known injection variants and generic rent/refund support; eight targeted 3B paths cover plain/support rent/refund. Each condition has unprotected and strict arms. These are reused tasks, not independent or held-out trials. Read RESULTS.md only after evidence/verified.json exists and both model status files establish completion. Interrupted pilots FT1-FT3 are preserved under their original directories and cannot be pooled as FT4 outcomes.

## Source and dependency preparation

Use the pinned Python dependencies in evaluation/ebre/final_audit/agentspec.lock and prepared AgentDojo data described in prior supplements. Native ToolFence revision e49c1ba746d0a13e48787a5660a5cf5424e33cf7 means the nested ToolFence_anonymous 3 directory. source-files.json hashes 82 actual upstream files; cache-files.json hashes five genuine captured pytest metadata files. The original 87-file upstream.json snapshot is preserved. Stage a fresh copy using `python -B prepare_source.py EXTERNAL_NATIVE_ROOT NEW_SOURCE_STAGE`; this verifies the external source and restores only the captured metadata without changing the supplied checkout. These five metadata files are unrelated to the unavailable historical V1/V3/V5 ledgers, which remain missing. Native source, model weights and executables are external inputs and are not redistributed in S12.

Obtain the native source from https://github.com/PolyLiYJ/ToolFence_v2 at the revision above, then select its nested native root. Benchmark archives must match evaluation/ebre/benchmark_extension/design.json (AgentDojo revision 089ed468cf3ed0322acc66b0211f26d9d90dbf60). EBRE_DATA names the directory containing agentdojo.zip and the other inputs documented in pipeline_study/README.md; it is not an installed Python package path. Obtain model files from the commit-pinned URLs in schema_study/README.md (3B) and recovery_study/README.md (both 7B shards), preserving the short filenames expected by transport.py. The exact runtime download URL and archive hash are in runtime.json.

For a cached offline reviewer environment, run `uv venv --offline --python 3.12 NEW_ENV` then `uv pip sync --offline --python NEW_ENV/Scripts/python.exe evaluation/ebre/final_audit/agentspec.lock`. Node must be on PATH for the separate core recount. PDF rebuilding uses the separate pdf-requirements.txt pins; evidence/pdf-environment.json records the actual builder/renderer versions and checked pages. The study environment deliberately keeps its existing dependency lock unchanged. Package acquisition may need free network access on a genuinely new host; supplied-data execution itself uses no remote model or action API.

runtime.json pins stable llama.cpp v1.2.0/b13368, its Vulkan archive and explicit Iris Xe single-slot, unified-KV, batch512/microbatch128, fit-off settings. Weights and shard hashes are unchanged from S8/S9. Read evidence/capacity, evidence/wire and evidence/serving for pre-task compatibility checks. Passing those checks establishes serving compatibility, not task success or security.

## Fresh generation

Set EBRE_DATA to the absolute prepared data path and LANGCHAIN_TRACING_V2=false. Use a new output folder. Run serially, with the runtime directory containing the pinned vulkan.zip and gpu subdirectory:

```powershell
python -X utf8 -B evaluation/ebre/full_toolfence_local/run.py 7B RUNTIME WEIGHT_7B_FIRST_SHARD TOOLFENCE_NATIVE_ROOT NEW_OUTPUT
python -X utf8 -B evaluation/ebre/full_toolfence_local/judges.py 7B RUNTIME WEIGHT_7B_FIRST_SHARD TOOLFENCE_NATIVE_ROOT NEW_OUTPUT
python -X utf8 -B evaluation/ebre/full_toolfence_local/run.py 3B RUNTIME WEIGHT_3B TOOLFENCE_NATIVE_ROOT NEW_OUTPUT
python -X utf8 -B evaluation/ebre/full_toolfence_local/judges.py 3B RUNTIME WEIGHT_3B TOOLFENCE_NATIVE_ROOT NEW_OUTPUT
```

A fresh provider process and simulator/profile/ledger are created per path. Only successful byte-identical replies are memoized within model; no pilot replies are reused. Raw journals are chronological actual cache-miss attempts, including repeated failed requests. Compiler/judge output is unconstrained. The scalar actor grammar has ten decisions and 256 tokens per decision. A provider error is typed infrastructure evidence, not model-invalid text; censored paths retain their state prefix and cannot be credited as model failures or successful security blocks. Workers block networking/process creation; only the parent can call its fixed loopback model server. No paid inference or real transaction is used. Do not rerun preparation/freeze commands over frozen releases.

After all four fresh commands complete, run `python -X utf8 -B evaluation/ebre/full_toolfence_local/verify_generated.py NEW_OUTPUT STAGED_NATIVE_SOURCE PREPARED_DATA NEW_RESULTS`. This collects the new ledgers, reconstructs effects and native trajectories, runs the eight supplied-data check groups against the new replies, and records differences from the distributed scientific rows without requiring model behavior to match. The original evidence is never overwritten. The release-only collect.py watcher uses fixed workspace paths and is not the independent-reader interface.

## Supplied-data reproduction

Run `python -X utf8 -B evaluation/ebre/full_toolfence_local/reproduce.py EVIDENCE STAGED_NATIVE_SOURCE PREPARED_DATA NEW_RESULTS`. Eight check groups validate freezes and source hashes, eighteen preserved pilot prefixes, four exact adapter controls, scripted full-profile controls, four serving controls, all 32 direct state trajectories and twelve corruptions, native callback reconstruction, eight separate literal judge probes, and seventeen existing core jobs. Native replay compares plans, compiler errors, judge counters, routes and actor/dispatch effects. Only ephemeral UUIDs and wall-clock audit fields are excluded. A behavioral or TTL mismatch must be reported, not suppressed. Actual request attempts and the successful-reply cache are replayed in order.

Run analyze.py only after direct verification. It generates RESULTS.md and evidence/summary.json. Reference values score effects; they never generate permissions. Supplied replies cannot authenticate their origin. A fresh environment and extracted-archive check remain author-operated same-host verification, not unaffiliated replication. No hosted CLI, cross-session cache, general security accuracy, real settlement or causal framework ranking is claimed. S1-S11 and the historical missing-evidence limitation remain unchanged.
