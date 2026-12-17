# Supplement S4 · Reviewer verification

[Reviewer findings](REVIEW.md) · [Manuscript](MANUSCRIPT.md) · [Machine-readable results](evidence/report.json)

This private review supplement accompanies checkout d2ca666e3946701c9092f682280e8679e37d781f. It adds verification programs, a receipt experiment, a decision analysis and an application load test. The earlier supplements remain unchanged. No service account, paid inference, external transaction or original historical ledger was used. This is a repeat by the same team on one machine.

## Check the results

Extract S4 in a new folder and run the following commands from its root with CPython 3.12. The archive includes the frozen comparison rows and Python modules required for this check.

~~~powershell
python -X utf8 -B evaluation/ebre/reviewer_audit/verify.py
~~~

The verifier compares full JSON records as sorted multisets after decoding. Only phase_us and total_us are removed from the SQLite comparison. It checks the formal results, gate cases, source failure, receipt outcomes, timing records and decision thresholds. Verification success means that the report accurately records the remaining historical failure. It does not make that test pass. The ZIP contains a SHA-256 manifest. The outer digest is provided separately. These checksums do not establish authorship.

## Repeat locally

Use the parent Git checkout with the S4 folder overlaid, the pinned local inputs and Python environment described in [S2](../benchmark_extension/README.md) and the clean Bun workspace and verified mongod.exe described in [S3](../mongo_extension/README.md). Keep the original Git objects available for V5.3. The report-only ZIP omits the full repository, dependency cache and upstream archives. Choose a new results directory.

~~~powershell
$py = 'tmp/ebre-upstream/.venv/Scripts/python.exe'
& $py -X utf8 -B evaluation/ebre/reviewer_audit/rerun.py tmp/fresh-review
~~~

The rerun driver executes the same stages sequentially and propagates exit 1 for the historical failure after writing the summary. A different failure stops at the affected step. Inspect steps.jsonl, pins/tests.json and report.json. The recorded review ran the benchmark jobs, SQLite study and functional database checks concurrently. The separate HTTP profile started after those studies ended. Use only the dedicated disposable workspace. No control changes are needed in the backend. The initial rate-limit trial is preserved separately in evidence/profile.txt and excluded from the profile analysis.

For the three new experiments alone, use receipts.py NEW_FILE.jsonl, threshold.py INPUT_DOJO.jsonl NEW_FILE.json and profile.py NEW_FILE.txt from this directory. The last command requires the S3 workspace synchronized by local.py. It starts four fresh localhost databases with random keys, synthetic users and one product each. The TypeScript test runs in the isolated backend directory to resolve the installed dependencies.

The report uses Windows 11, CPython 3.12.10, SQLite 3.49.1, Node 24.16.0, Bun 1.4.5 and MongoDB 8.0.26. For a new PDF run the following with ReportLab 4.4.9 from the checkout root.

~~~powershell
python -B evaluation/ebre/reviewer_audit/render.py evaluation/ebre/reviewer_audit/MANUSCRIPT.md tmp/new-review.pdf
~~~

## Evidence map

- [SQLite](evidence/sqlite/commands.jsonl) retains all ten step results. The study contains six comparison arms, nine single removals and two combined removals. The hosted entries report dry runs. [Staging](evidence/stages.jsonl) and [local output replay](evidence/local_replay.jsonl) are separate from the matrix.
- [AgentDojo](evidence/dojo.jsonl) and [tau-bench](evidence/tau.jsonl) retain fresh primary outcomes from local tool execution. The nine-table [analysis check](evidence/verify.txt) also uses frozen secondary inputs. Secondary tool executions, drift audits and model generation were not repeated in S4.
- [Replica](evidence/replica/run.txt), [approval](evidence/replica/gate/results.csv) and [standalone](evidence/single/run.txt) describe the functional rerun. [Source tests](evidence/pins/tests.json) retain the unresolved reconciliation. The original hashes and platform transformations are in [pins.json](evidence/pins/pins.json).
- [Receipt fixtures](evidence/receipts.jsonl) use a temporary SQLite store per condition and keep the writer intact. [Load records](evidence/blocks.txt) include warmups marked -1. Each main block contains three concurrency settings and three operations. Request percentiles pool all four runs. Throughput uses the median of four burst rates. CPU covers the Bun process with its HTTP client. Memory readings are end-of-burst samples. Database CPU was not collected.
- [Threshold analysis](threshold.py) uses rational arithmetic and compares each joint bound against subset enumeration. The archived-input exploratory calculation in evidence/exploratory.json is identical to the calculation from fresh primary rows. It is an ex post sensitivity analysis.
