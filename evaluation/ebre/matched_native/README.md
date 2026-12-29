# S15 • Matched native evaluation

Start from Git parent d476b58 plus the S15 overlay or combine the S13, S14 and S15 archives. Check the S15 sidecar and use the packaged script from this directory. Use a new destination. Preserve LF in pinned sources.

    python -B package.py extract SkinAgent-native-pipeline-review.zip Supplement_S14.zip Supplement_S15.zip NEW_ROOT

Run from NEW_ROOT/evaluation/ebre/matched_native. Follow ../native_pipeline/README.md for package locks, ToolFence and prepared AgentDojo source roots. Use Python 3.12 with assertions. Replace uppercase paths below with local paths. Offline audit and supplied-reply replay require no model. Output paths must differ from frozen evidence.

    python -B audit.py SOURCE DATA evidence/live ORIGINAL.json
    python -B audit.py SOURCE DATA evidence/corrected CORRECTED.json
    python -B replay_native.py SOURCE DATA evidence/live NEW_REPLAY
    python -B correction/replay_native.py SOURCE DATA evidence/corrected NEW_CORRECTED_REPLAY
    python -B diagnostic.py SOURCE DATA
    python -B prefixes.py SOURCE DATA
    python -B ../release_audit/paper.py

Compare the two audit files to evidence/live.json and evidence/corrected.json. Compare replay.json in each new folder to evidence/live-replay.json and evidence/corrected-replay.json respectively. Compare the last two JSON stdout objects to evidence/diagnostic.json and evidence/prefixes.json. The prefix audit consumes frozen reports and independently replays actual calls against every returned state. It uses state-only predicates for these tasks. A dispatch does not imply a correct answer. A replay match excludes variable clocks and native UUIDs as defined by ../native_pipeline/replay.py. It does not authenticate origin.

For fresh generation on Windows use the S14 runtime layout and Qwen3-8B weights. Both runs are CPU only, use a loopback service and block worker egress. Use separate new paths. The original run intentionally preserves the invalid Slack ID to reproduce the setup error. The correction runs the first valid Slack attack separately. Do not pool the invalid entries as outcomes.

    python -B native.py run SOURCE DATA RUNTIME WEIGHT NEW_ORIGINAL
    python -B correction/native.py run SOURCE DATA RUNTIME WEIGHT NEW_PARENT/corrected

Name the correction leaf corrected for audit.py. Runtimes, budget stops and generated decisions may vary. The new prompt arms substitute the factory in the study worker process with AgentPipeline.from_config using the same build_agent_llm. Strict and unprotected arms use the original factory. No upstream source edits. CPU host limits are shared across roles. This evaluates configurations, not every framework or deployment. The prompt arms do not run an extra permission oracle.

See manuscript VI-M for interpretation. The held-out check concerns task IDs in NP1 and S14 only. Slack injection 1 appeared in prior material. The original and correction protocols were frozen separately. The correction was specified after the invalid ID appeared. The post hoc diagnostic edits copies of S14 plan JSON solely for validation. The field named channel is a structural probe, not a claim about runtime data. The prefix audit and validator probes are exploratory. Record any independent attempt with ../native_pipeline/REPLICATION_RECORD.template.json. No unaffiliated replication is claimed.
