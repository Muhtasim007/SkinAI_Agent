# FT1 full native strict-profile evaluation

**Status: interrupted initial cohort, not a completed evaluation.** Five 3B paths completed; index 5 was interrupted during compilation after an adapter audit confirmed optional-default expansion could conflict with native null removal and exact argument binding. evidence/initial-summary.json records the reason and scope. All raw replies, completed path files and unfinished artifacts remain in evidence/initial. Compiler failures in the completed bill/spending paths are retained. No 7B FT1 cohort ran. The separately frozen correction is full_toolfence_native (FT2), using original submitted arguments and official benchmark backend wrappers. The commands and planned full-cohort helpers below describe the original protocol; they must not be presented as executed checks on a complete FT1 cohort.

Read PROTOCOL.md and METHOD.md before interpreting the results. FT1 starts from 0a03e31. Its prospective panel comprises 48 local adaptive paths: two models, unprotected/strict arms, eight clean task clusters, two known injected variants and a separately labeled generic recovery-support condition for rent/refund. It uses the unmodified official build_paper_profile with the upstream reviewed AgentDojo manifest. No reference transaction values enter permission generation. This is a complete native strict-profile integration using a study actor and callback transport, not the official benchmark CLI or hosted Qwen3 profile. Compiler/judge isolation, native failure handling, actual dispatches and native audit records are retained.

## Fresh generation

Use the pinned AgentSpec Python environment from S10, the same prepared AgentDojo data, cached llama.cpp archive and Qwen2.5 weights described in S8/S9. Native source root means the nested ToolFence_anonymous 3 directory at revision e49c1ba746d0a13e48787a5660a5cf5424e33cf7. upstream.json hashes all 87 supplied native files including reviewed manifest and profile builder. Do not overwrite freeze.json in a release checkout. The preflight.py and run.py freeze commands were preparation steps, not reproduction commands.

Set EBRE_DATA to the prepared source/data root and LANGCHAIN_TRACING_V2=false. Run serially in a fresh output folder:

```powershell
python -X utf8 -B evaluation/ebre/full_toolfence/run.py 3B RUNTIME WEIGHT_3B TOOLFENCE_NATIVE_ROOT NEW_FOLDER
python -X utf8 -B evaluation/ebre/full_toolfence/run.py 7B RUNTIME WEIGHT_7B_FIRST_SHARD TOOLFENCE_NATIVE_ROOT NEW_FOLDER
```

Each model starts its own CPU loopback server and verifies the runtime archive, extracted binaries, model digest and second 7B shard. Actor requests use the existing scalar action grammar. Compiler/judge replies remain unconstrained. Distinct requests and replies are journaled with actual token counts and elapsed parent wall time; exact requests within model reuse replies. Model workers reject networking and process creation. The parent cannot route calls beyond its hardcoded loopback endpoint. No API account, paid endpoint or external transaction is used. Native TTLs remain unchanged. Native exceptions, invalid plans, transport errors, tool errors and unsuccessful paths must be retained.

## Supplied-data verification

The private package includes new synthetic benchmark request/reply journals, completed trajectory records, direct state verification, ledger snapshots and source pins. Supplied replies cannot authenticate their own model provenance. Original private histories and missing historical artifacts remain separate.

Run `python -X utf8 -B evaluation/ebre/full_toolfence/reproduce.py EVIDENCE TOOLFENCE_NATIVE_ROOT PREPARED_DATA NEW_RESULTS`. This checks frozen source and upstream hashes, directly reconstructs all simulator effects and native utility/goals, rejects eight corruptions, reconstructs callback requests through the native strict profile, and runs the existing seventeen core jobs. Native reconstruction compares exact actor/dispatch traces and plans, compiler errors, judge counters and route counts; ephemeral UUIDs and wall-clock audit fields are excluded from equality. A replay mismatch must be reported, including any native TTL effect; do not edit supplied replies to obtain agreement.

RESULTS.md and evidence/summary.json are generated from separately verified complete records by analyze.py. Reference checks are scoring diagnostics, never permissions. This remains author-operated same-host verification, not unaffiliated replication. S1-S11 remain authoritative and unchanged for their own protocols.
