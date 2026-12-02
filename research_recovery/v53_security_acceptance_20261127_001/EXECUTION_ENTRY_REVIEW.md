# Execution entry

Original source candidate/synthetic_core_candidate/src/external_injection_candidate.ts:19-80 constructed V5.3 sessions for each arm and returned them directly. runArm checked running, stopped and started but not assigned order. The review tests demonstrate both observations in RAW_OFFLINE_TEST_LOGS/review-suite. Corrected source in this package requires order, keeps sessions in closure, exposes diagnostics snapshots, and rejects a different or repeated arm. `runArm` remains the sole returned execution method. The separate candidate binds changed files using candidate/RUNNER_SOURCE_BINDING.json. Its treatment implementation remains inherited.

Caller-owned fake transport and stage ports are trusted objects. A malicious caller with direct access to those objects can act outside runArm. This review does not assert security against a hostile host process.
