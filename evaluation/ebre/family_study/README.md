# FP3 second-family local evaluation

The frozen protocol uses cached SmolLM2-360M-Instruct Q8_0 with the FP1 runtime, two tasks, three pipelines and three gates. See ../adaptive_study/README.md for model and runtime source identities. Full models and quantizations differ from Qwen. Use model identity SmolLM2-360M and the same generation, journal, analyze, Node and state-replay commands as ../coverage_study/README.md, replacing coverage_study with family_study. There is one model and 36 paths. setup.py documents derivation and must not be rerun on the released tree.

Verify committed results with `python -B evaluation/ebre/family_study/analyze.py` and `node evaluation/ebre/family_study/crosscheck.mjs`. With the pinned simulator environment and EBRE_DATA, run `python -B evaluation/ebre/family_study/verify_effects.py`. A generation rerun additionally requires the pinned local weights and runtime. No paid API is used.
