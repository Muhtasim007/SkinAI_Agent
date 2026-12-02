# Offline reproduction

Use native macOS Bun1.3.14 with the existing local TypeScript5.9.2 and Bun type dependencies. No package install is required or performed. Provide the unchanged security-review ZIP and an existing dependency directory to prepare_test_workspace.py. It verifies the ZIP and every manifest checksum, extracts the pinned candidate and adds only focused_tests/deadline.ts. This is a test workspace of the original runtime digest.

    python3 prepare_test_workspace.py /path/SKINAGENT_V53_SECURITY_ACCEPTANCE_REVIEW_20261127_001.zip /path/existing/node_modules
    python3 run_offline.py new-type type
    python3 run_offline.py new-deadline deadline
    python3 run_offline.py new-regression suite

Use unused log labels. Every command first executes the OS socket/private-file denial probe. Failure blocks the corresponding test. run_offline.py uses a clean environment, no dotenv loading, no install, no Bun configuration file and a120-second process timeout. stderr retains Bun's denied ancestor/tsconfig read attempts. They did not prevent execution. Actual commands and exit codes are recorded in RAW_OFFLINE_TEST_LOGS. The runtime source and dependencies are referenced by verified baseline rather than repackaged as a new candidate.
