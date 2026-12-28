# Reproduce the continuation sensitivity and native CPU follow-up

The frozen revision begins at f76a2810bf00eac4cbe40283aeb652d3f90da3e7. METHOD.md gives the estimand, assumptions, proof and archived results. PROTOCOL.md fixes the fresh native clean comparison. Two Qwen3 clean tasks outside the previous native panel broaden task coverage under local CPU operation. The archived sensitivity analysis and the CPU comparison use different data and answer different questions.

Run the following from the repository root with Python 3.12 and assertions enabled. Paths in uppercase stand for local directories or new output files.

```powershell
python -X utf8 -B evaluation/ebre/continuation_sensitivity/sensitivity.py NEW_SENSITIVITY.json
python -X utf8 -B evaluation/ebre/continuation_sensitivity/availability.py NEW_AVAILABILITY.json
python -X utf8 -B evaluation/ebre/continuation_sensitivity/verify_native.py TOOLFENCE_NATIVE_ROOT PREPARED_DATA evaluation/ebre/continuation_sensitivity/evidence/native NEW_NATIVE_VERIFICATION.json
```

For request-level reproduction using the saved replies:

```powershell
python -X utf8 -B evaluation/ebre/continuation_sensitivity/replay_native.py TOOLFENCE_NATIVE_ROOT PREPARED_DATA evaluation/ebre/continuation_sensitivity/evidence/native NEW_REPLAY_DIRECTORY
```

The four replay groups match all 12 recorded requests and projected native outcomes. For the timed-out compiler, replay supplies the recorded error and makes no second inference attempt. Native UUIDs and timing audit fields are outside the compared projection.

The first command checks the frozen archive inputs and exhaustively validates the bound on small controls. The second enumerates binary outcomes for unavailable endpoints in the earlier panel. The third independently verifies the original source inputs, durable runtime records, actual simulator calls and native predicates. Comparison to the released JSON files uses exact parsed equality. These commands need no model weights or hosted account. The verifier expects the 89-package environment pinned by the native_pipeline/packages.lock. Prepare the external ToolFence and AgentDojo source inputs using native_pipeline/README.md.

For new inference, obtain the pinned local runtime and weights using native_pipeline/README.md and run native.py with the run subcommand and five arguments: native ToolFence root, prepared data root, pinned runtime root, Qwen3 GGUF, and a new output directory. The supplied results contain the original run. A new run can differ and receives its own verification record. No hosted provider or external transaction is required.

Supplement S14 overlays the files in this directory and the current manuscript and research response on the prior private reviewer archive. Use the supplied SHA-256 sidecar and per-file manifest. The native source, tools, package dependencies, runtime and weights are external inputs. The package includes synthetic benchmark records. The original historical source binding and ledgers remain missing. Any same-author rerun counts as artifact verification. Unaffiliated replication remains open.

To verify the overlay against the previous release, keep SkinAgent-native-pipeline-review.zip, Supplement_S14.zip and its checksum in the same directory. Use the package.py extract command with the two ZIP paths and a new local directory. It verifies the pinned parent archive and every member digest. Run the preceding commands from that extracted directory. Rebuild the manuscript with the pinned ReportLab environment using evaluation/ebre/release_audit/paper.py. Record the archive digest, result comparisons and your environment with the reproduction report.

The first extraction exposed CRLF/LF differences in the inherited branches and views JSONL files. The released verifier accepts the two exact input digests after byte comparison with CRLF normalized. The original method freeze and analysis script are preserved alongside the new reproduction pins. The sensitivity algorithm and original output are unchanged.
