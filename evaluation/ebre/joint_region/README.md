# Joint contrast-region audit

Read PROTOCOL.md, METHOD.md and evidence/results.json. Run `python -X utf8 -B evaluation/ebre/joint_region/region.py` from the project root. The standard-library-only program checks frozen code/input digests, runs exhaustive validation, checks marginal equality against S6 and regenerates deterministic results. No model weights, API or external source checkout is needed. Results use original S6 supplied outcomes and do not revise them. The primary result provides no empirical tightening; this is a retained negative methodological experiment.
