# Reproduce the detached adapter tests

Native macOS and existing Bun1.3.14/TypeScript5.9.2 dependencies were used. No packages were installed. The four frozen validator snapshot files retain their original byte hashes. The full frozen controller is referenced by digest and remains in the repository. No controller arm, catalog, stage port, database or model is executed by this adapter.

Provide an existing local dependency directory via adapter/node_modules, then run from the package root with fresh log labels:

    python3 run_offline.py fresh-type type
    python3 run_offline.py fresh-tests suite

Each command runs a Seatbelt socket/private-file denial probe first, then Bun with no dotenv loading, no install, no config and a clean inherited environment. Bun's denied ancestor-path reads remain visible in stderr. Test states are new local adapter/artifacts directories and are excluded from the ZIP. They are engineering fixtures only.

The final source is adapter/src. adapter/SOURCE_BINDING.json covers all adapter and frozen-validator code. Source/code hashes and all actual command/exit records are included. Tests verify signatures using ephemeral synthetic keys, never real human approvals. Private keys, synthetic credential markers and opaque markers are not exported. Failure source snapshots under RAW_OFFLINE_TEST_LOGS are retained historical code from this implementation and are not the current entry.

The in-memory credential callback in the private HTTPS implementation is never called by this task. No real transport CLI or launcher exists. The returned event records distinguish origin NONE, INJECTED_FAKE_HTTP, REAL_PROVIDER_HTTP and LOCAL_VALIDATION_REPLAY. The current validator's diagnostic origin labels are preserved rather than overwritten.

No raw provider body or opaque content hash is retained. Capture integrity binds approved payload, safe projection hash, byte count, request identity and frozen runtime. Malformed/inconsistent usage is retained as a held response with null accepted usage, while the safe frozen reason indicates the failure. Actual invoice remains null. A later billing reconciliation must use separately authenticated records.

Red-to-green history is recorded in ADAPTER_TEST_RESULTS.json. An initial runtime-private-method regression failed35/36, then passed after using #requestOnce. A bytewise UTF8/BOM regression failed36/37 until explicit normalization and captured-byte binding were corrected. All37 final controls and final typecheck pass. Repeated runs are not independent research observations.
