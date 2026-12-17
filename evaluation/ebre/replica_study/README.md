# Supplement S5 · Scheduling and multi-member verification

[Manuscript](MANUSCRIPT.md) · [Design](DESIGN.md) · [Summary](evidence/summary.json) · [Raw paired runs](evidence/matrix) · [Finite checks](evidence/model.json)

The change to the application is confined to apps/backend/src/services/cart-release.ts and product-writer.ts. The earlier S1-S4 records are retained separately. Use the S5 overlay with the parent checkout at d2ca666e3946701c9092f682280e8679e37d781f. The local experiment uses disposable data and requires no provider credentials.

## What the scheduler guarantees

After authenticating the request, the application reads a pending product ID as a scheduling hint. It waits for the previous local writer for that product before opening a transaction. An absent hint, including an already executed proposal, follows the ordinary transaction path. No check relies on the hint. The transactional writer verifies the session, evidence and live state again. It still updates the product and session documents, checks the cart version, consumes the pending action conditionally, and records a receipt with majority write concern. The lane is released on success or error before a fresh snapshot checks the outcome.

There is one queue per product per backend process, with at most 32 admitted calls per product and 1,024 in total, counting active calls. Excess requests receive HTTP 503 with release_busy. Clients should retry with the same action ID. There is no deadline on queueing itself. Expiry and revocation are evaluated by the writer. Cross-process conflicts remain the database's responsibility. A separate active approval may still complete if the caller disconnects.

The default is FIFO. Setting CART_RELEASE_SCHEDULING=off restores immediate transaction admission without a scheduling lookup. Both paths need the same secret CART_RELEASE_KEY and a transaction-capable MongoDB. The default standalone Compose database remains unsuitable for committing approvals. No application credentials, data or production MongoDB configuration were changed.

The package carries the example and Compose changes as configuration.patch. On a fresh checkout at the base revision, extract the overlay and use git apply evaluation/ebre/replica_study/configuration.patch from its root. This step is unnecessary in the updated working tree.

## Scope of the rerun

The final matrix used 384 measured approvals and 16 warmup approvals across eight fresh databases. Two more databases tested four forced primary changes. The tests passed with the application request limiter enabled. The final TypeScript compilation exited zero. See the [queue and measurement tests](evidence/unit.txt) and [functional rerun](evidence/replica/run.txt).

The [regression directory](evidence/regression) preserves the SQLite model and 12 transaction tests, seven benchmark monitor tests, receipt rerun, S1-S4 checks and reanalysis of stored benchmark rows. The 32 receipt results matched S4. Model inference and full AgentDojo and tau-bench simulators were not repeated in S5. The [historical check](evidence/regression/pins/tests.json) again returned 52/53 with exit 1. The original binding and V1, V3 and V5 ledgers remain unavailable. No missing inputs were recreated.

## Verify the report

Use Python 3.12 with assertions enabled. From the repository root or an extracted S5 folder run

~~~powershell
python -X utf8 -B evaluation/ebre/replica_study/analyze.py
python -X utf8 -B evaluation/ebre/replica_study/model.py
python -X utf8 -B evaluation/ebre/replica_study/envelope.py
~~~

The comparison checks both arms before computing time differences. Each archived block pins the runner and every backend source file by SHA-256. The report verifier compares the two updated service files and study runner against these pins. Preserve file bytes. The outer digest checks the private package against the matching copy. It supplies no third-party attestation.

## Repeat on a local Windows host

Follow the S3 instructions in evaluation/ebre/mongo_extension/README.md to provision an isolated tmp/review-app-local workspace, Bun 1.4.5, Node 24.16.0 and tmp/mongod.exe from MongoDB Community 8.0.26. Use the recorded Python environment or compatible Python 3.12. Do not put secrets or environment files in the temporary workspace. The study needs enough memory for three local database processes. Keep the computer otherwise idle if collecting timings.

Use fresh output paths. The S3 launcher synchronizes TypeScript to the isolated workspace and runs the updated route. The S5 launcher then checks source equality, limits the child environment, chooses new loopback ports, starts one or three local members with disposable directories and an ephemeral key, waits for election, then runs the HTTP tests and stops its own members. The fault test forces stepdowns only inside these newly initialized test sets. Do not run the test script directly against an existing deployment.

~~~powershell
$base = 'evaluation/ebre'
$study = "$base/replica_study"
$dest = 'tmp/fresh-s5'
python -X utf8 -B "$base/mongo_extension/local.py" "$dest/replica"
python -X utf8 -B "$base/mongo_extension/local.py" "$dest/single" --standalone
python -X utf8 -B "$study/cluster.py" "$dest/matrix" matrix
python -X utf8 -B "$study/cluster.py" "$dest/fault2" fault
python -X utf8 -B "$study/cluster.py" "$dest/fault3" fault
python -X utf8 -B "$study/model.py" "$dest/model.json"
Push-Location tmp/review-app-local/apps/backend
bun --no-env-file --no-install test tests/product-writer.test.ts tests/approval-measures.test.ts *> ../../../s5-unit.txt
node ../../node_modules/typescript/bin/tsc --noEmit
Pop-Location
Copy-Item tmp/s5-unit.txt "$dest/unit.txt"
python -X utf8 -B "$study/analyze.py" "$dest" --write
~~~

A real rerun can differ in retries, election outcomes and timings. The published analysis uses the two final fault runs and excludes the earlier pilot and initial fault run. The first fault pilot passed at runtime, but the TypeScript compiler rejected a plain read-concern options object in the test. The final experiment uses the driver's ReadConcern constructor. The first timing pilot used the earlier harness. Preliminary records are kept for transparency.

## Reading the evidence

- Each load run includes two warmup approvals. The main data comprise three conditions, two scheduling arms and eight requests per arm per condition. The 100 API requests include staging. Requests are timed from loopback submission through parsing. The wall interval includes the entire batch. Verification queries follow timing. CPU covers the Bun client and server process. The write-conflict counter covers the primary process over the burst. Callback counts measure re-entry into either transaction body. A commit-only driver retry need not rerun a callback.
- Cases in fault2 and fault3 use one HTTP application and three voting data-bearing members on the same host. The test harness wraps transaction callbacks to pause at specific boundaries. It observes agreement with majority reads on each directly addressed member and checks exactly one receipt, one execution audit, one consumed action and one correct cart on the primary. The logged election interval includes polling. The tests do not induce a partition, simultaneous node loss or a crash during the commit command.
- model.py explores two admitted requests, a single edit or revocation, and at most one abort. The control that ignores a change is an abstract counterexample only. envelope.py uses the hot and spread wall times rounded individually to microseconds. It computes the full set of workload fractions with nonnegative paired savings, including possible disconnected intervals. Neither the model nor the load test certifies other deployments.
- The manuscript is rendered by render.py using the S2 chart inputs and ReportLab 4.4.9. From this folder run python -B render.py MANUSCRIPT.md ../../../output/pdf/EBRE-replica-study.pdf.
