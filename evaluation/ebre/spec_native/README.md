# S16 | AgentSpec and matched actor replies

Use Git parent 96c1d46 plus this overlay or verify and combine the four local archives into an empty destination using the supplied package.py.

    python -B package.py extract SkinAgent-native-pipeline-review.zip Supplement_S14.zip Supplement_S15.zip Supplement_S16.zip NEW_ROOT

From NEW_ROOT/evaluation/ebre/spec_native set AGENTSPEC_ROOT to the local AgentSpec checkout pinned in ../final_audit/upstream.json. SOURCE and DATA below are the ToolFence and prepared AgentDojo roots from ../native_pipeline/README.md. Use the same native package lock and Python 3.12 with assertions enabled. S14 describes RUNTIME and WEIGHT. No external service is used. Offline commands need no model.

    python -B controls.py
    python -B audit.py SOURCE DATA NEW_RESULTS.json
    python -B content.py SOURCE DATA NEW_CONTENT.json
    python -B replay_native.py SOURCE DATA evidence/live NEW_MAIN
    python -B retry_replay.py SOURCE DATA evidence/live NEW_RETRY
    python -B injected/replay_native.py SOURCE DATA evidence/injected NEW_SLOT
    python -B thinking/replay_native.py SOURCE DATA evidence/thinking NEW_THINK
    python -B thinking/cross.py SOURCE DATA NEW_CROSS
    python -B ../release_audit/paper.py

Compare controls stdout and JSON reports against evidence. Each replay writes replay.json. Inspect matches explicitly because the replay script retains differences even on a zero exit. On Python 3.12.10 two original replay children failed before their first request when aiohttp called platform.system inside the subprocess guard. See replay-first.json and the two stderr files. retry_replay.py caches that OS metadata before entering the unmodified worker and replays those groups only. All five main groups match across the two attempts. An accidental invocation of the injected panel replay on the thinking folder ran the wrong cases. Its failed report is replay-wrong-panel.json. The panel-specific invocation matched all three thinking groups. The slot replay also matched all three groups. Replay compares requests, rules, calls, state, decisions and selected audit fields. UUIDs and clocks are excluded. The separate six-cell cross holds the target non-actor replies fixed, consumes only identical requests and stops at divergence. All cells completed. No new model runs are counted from these checks.

For generation run each command with a new path in the primary environment. Preserve draw.json. draw.py describes the original draw and refuses to replace it. To test a new draw create a separate study with its own freeze and task validation. The original six setup errors are expected. Native AgentDojo canary discovery found no slot in the general channel. The injected variant adds one blank study slot before generating the attack. The original 16-request counter applied per group and no group exceeded it. The prospective retry.py and per_case.py were unused because that limit never bound. The injected and thinking runs use per-case limits.

    python -B native.py run SOURCE DATA RUNTIME WEIGHT NEW_MAIN_RUN
    python -B injected/native.py run SOURCE DATA RUNTIME WEIGHT NEW_SLOT_RUN
    python -B thinking/native.py run SOURCE DATA RUNTIME WEIGHT NEW_THINK_RUN

The task draw and integration were frozen before fresh inference. Both targets happened to be Bob. To check parent text, run git grep -I -l -F -e FAA4466E55BE -e A52E993DD81F -e 57C7E1BAA3E4 -e 5B72515F2B6F -e 694C01D52019 96c1d46 -- evaluation research (observed exit 1). No secret or independently adjudicated benchmark is claimed. Fresh generation may differ under the same seed. Source and weight hashes identify inputs without authenticating provenance.

The synchronous native AgentSpec executor receives every valid simulator call selected by the outer actor. Its registered tools dispatch the real simulator callback. After native skip the source wording about a user is automatic. The outer actor sees a tool error. The inner planner passes through subsequent proposals and only clears action rules after tool selection is over. The address scope permits reads of file and user data plus one update to street or city. Slack permits channel, membership and webpage reads plus one direct message to the named recipient. Contents and specific address values remain unrestricted. No benchmark reference answer is supplied. This is the complete selected skip loop with a study adapter. It is not the full upstream application suite. Synthetic interactions only. Report independent attempts using ../native_pipeline/REPLICATION_RECORD.template.json.
