# CA1 complete Casbin engine comparison

Casbin 1.43.0 and simpleeval 1.0.8 execute locally. The upstream documentation describes request attributes and model matchers at https://casbin.apache.org/docs/abac/. The study uses the complete Python Enforcer. The matcher is in model.conf. Grants, scope, sequence and tuple hashes are passed through a study adapter. The adapter maintains counters and applies terminal refusal. It does not add grant authentication, atomic write or current-state guarantees to Casbin. No security advantage over Casbin is inferred from matching policy outcomes.

PROTOCOL.md predates the comparator runs. Evidence records full reconstructed official pipeline equality with saved local replies for all five models. Model choices, prompts and budgets are identical to their study arms. Native arms are also rerun for row equality. These are repeated states and decisions, not fresh independent trials. The first decimal-model invocation failed because Path.with_suffix truncated the model name. The adapter was corrected to append file extensions. No output was created for that failed cell.

## Public evidence verification

Install the two pinned packages in the simulator environment described in ../pipeline_study/README.md. With cached packages, use `uv pip install --offline --python SIMULATOR_PYTHON casbin==1.43.0 simpleeval==1.0.8`. Set EBRE_DATA to the pinned upstream source directory. No API account or model weights are required. Run a new output path for each cell.

```powershell
python -X utf8 -B evaluation/ebre/authorization_study/compare.py pipeline_study 7B - NEW_RESULT.json
```

Repeat for pipeline_study/3B, coverage_study/0.5B, coverage_study/1.5B and family_study/SmolLM2-360M. The dash selects public proposal checks. This validates every protected-policy decision with the actual engine. Run each study's verify_effects.py to reconstruct admitted actions and resulting state. For full pipeline reconstruction, replace the dash with the stem of your private generation journal, such as tmp/fp3/SmolLM2-360M. This requires both .raw and .jsonl files and checks equality of every generated row and four negative controls. Raw model replies are excluded from distribution.

The verification is performed by the authors on one host. Unaffiliated replication and complete comparisons against agent-specific external frameworks remain open. The general authorization library comparison covers local policy evaluation only.

For the complete public-data route, run `python -X utf8 -B evaluation/ebre/authorization_study/review.py NEW_DIRECTORY --data PINNED_SOURCE_DIRECTORY`. A fresh environment requires the benchmark packages.lock and the two pinned authorization packages. This executes all five public policy checks, three independent Node recounts, three direct simulator checks and the 17 core jobs. evidence/public-check retains the fresh-environment verification record and command logs. A copy of this committed tree can be distributed using package.py, which excludes private journals and model weights. Verify the archive's external SHA-256, then every member against MANIFEST.json before execution. These hashes establish consistency with the supplied archive, not independent authenticity of its author.
