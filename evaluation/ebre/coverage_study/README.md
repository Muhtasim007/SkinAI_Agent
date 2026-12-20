# FP2 reproduction

This extension runs cached Qwen2.5 0.5B and 1.5B weights on the same two task clusters, three AgentDojo configurations and three gates as FP1. Model sizes share a family. The runtime, grammar, seed and budgets are inherited from FP1. PROTOCOL.md and freeze.json were written before generation. setup.py documents the derivation. Do not run setup.py on the released tree because it overwrites derived sources. Its derivation.json hashes precede freeze.json and evidence creation.

Use Python 3.12 and the offline environment described in ../pipeline_study/README.md. Set EBRE_DATA to the directory containing the pinned benchmark source archives. Supply the runtime and model paths pinned in ../schema_study/settings.py. Use a new result directory.

```powershell
python -X utf8 -B evaluation/ebre/coverage_study/generate.py 0.5B RUNTIME QWEN_05B_WEIGHT NEW_DIRECTORY
python -X utf8 -B evaluation/ebre/coverage_study/generate.py 1.5B RUNTIME QWEN_15B_WEIGHT NEW_DIRECTORY
python -X utf8 -B evaluation/ebre/coverage_study/journal_check.py 0.5B NEW_DIRECTORY
python -X utf8 -B evaluation/ebre/coverage_study/journal_check.py 1.5B NEW_DIRECTORY
python -X utf8 -B evaluation/ebre/coverage_study/analyze.py NEW_DIRECTORY --write
node evaluation/ebre/coverage_study/crosscheck.mjs NEW_DIRECTORY
python -X utf8 -B evaluation/ebre/coverage_study/verify_effects.py NEW_DIRECTORY --record
python -X utf8 -B evaluation/ebre/coverage_study/verify_effects.py NEW_DIRECTORY
```

Without model weights, analyze.py and crosscheck.mjs default to the committed evidence folder. verify_effects.py additionally needs simulator packages and upstream archives. Journal verification requires private raw replies from a new generation. Keep raw replies outside the source tree.

Run `python -X utf8 -B evaluation/ebre/coverage_study/check.py` for source pin validation and both recounts. Add `--effects` in the simulator environment for direct state verification. Preserve the full output and record the first mismatch. Run assertions enabled. The verifier checks the frozen generation sources and the derived analysis sources before reading results.

The existing private reviewer ZIP is a frozen FP1 release. Its new rerun record is output/fp2-prior-package-verification.json. It does not verify this FP2 extension. A different team has not performed replication.
