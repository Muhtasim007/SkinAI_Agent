# Supplement S3 · MongoDB approval and source verification

[Revised manuscript](MANUSCRIPT.md) · [Counts and timings](evidence/summary.json) · [Source pins](evidence/bindings1/pins.json) · [All 53 results](evidence/bindings1/tests.json)

This private supplement is an overlay for a disposable copy of SkinAI_Agent at Git revision `bac31e755bc81a1eef7d068687cc1340ce53ee72`. It contains changed backend sources, tests, logs, manuscript and rendering inputs. The full Git history, dependencies, installed database, secrets and earlier supplements are separate. S1 contains the SQLite study. S2 contains the benchmark analysis. The earlier mocked cart probe predates transactional release and is superseded here.

## Check the records without a database

From the project root, using CPython 3.12 with assertions enabled, run

~~~powershell
python -X utf8 -B evaluation/ebre/mongo_extension/analyze.py --verify
~~~

This recalculates the summaries of the final runs and checks that the historical failure remains visible. It does not turn that failure into a passing test. The archive includes MANIFEST.sha256 for byte checks. The separate ZIP digest detects differences from the local package. Neither digest authenticates the publisher.

## Repeat the experiment on Windows

We used Python 3.12.10, Bun 1.4.5, Node 24.16.0 and MongoDB Community Server 8.0.26. Use a clean copy of the pinned checkout and extract S3 there. Keep the original Git objects available for the source test. Use a clean dependency workspace under tmp/review-app-local without environment files. On this host the original Bun junctions pointed to an old project path. We reused the installed packages in a separate copy prepared with research/review_verification/offline_app.py --backend. That helper is specific to this machine. On a fresh installation, an equivalent isolated workspace can be prepared from a locally provisioned Bun cache as follows. Use a new destination. Skip this step when the isolated copy is already prepared.

~~~powershell
New-Item -ItemType Directory -Path tmp/review-app-local -Force
git archive --format=zip --output=tmp/review-app-local/sources.zip bac31e755bc81a1eef7d068687cc1340ce53ee72 -- package.json bun.lock turbo.json apps/backend apps/client packages tests/api
Expand-Archive -LiteralPath tmp/review-app-local/sources.zip -DestinationPath tmp/review-app-local
Push-Location tmp/review-app-local
bun install --frozen-lockfile --offline
Pop-Location
~~~

Place a verified Windows x86_64 mongod.exe at tmp/mongod.exe. We used the [Community archive](https://www.mongodb.com/try/download/community-edition/releases/archive). The [download checksum](https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-8.0.26.zip.sha256) for the ZIP was acdf84ed6df2660dfb008c2f77f74a0d21acec38e6b77ef10e789b201348ee12. The extracted executable SHA-256 was 52323d2981aba74f9294c54d86469e796a96062c0fe6de74fce2ed1cb938e513.

~~~powershell
$study = 'evaluation/ebre/mongo_extension'
1..3 | ForEach-Object {
  python -X utf8 -B "$study/local.py" "tmp/fresh-replica$_"
  if ($LASTEXITCODE -ne 0) { throw "Replica run $_ failed" }
}
python -X utf8 -B "$study/local.py" tmp/fresh-single --standalone
Push-Location tmp/review-app-local/apps/backend
node ../../node_modules/typescript/bin/tsc --noEmit
bun --no-env-file --no-install test tests/approval-measures.test.ts
Pop-Location
python -X utf8 -B "$study/bindings.py" tmp/fresh-pins
~~~

Use new output paths each time. The launcher copies backend TypeScript and tests into the isolated workspace. It starts a fresh localhost database with a temporary directory, clears provider settings, creates a new key and uses synthetic users. It stops that process on exit. Do not aim the fixture scripts at an existing database. The final command intentionally propagates the suite's nonzero exit when historical records are missing.

## Evidence map

- replica1 through replica3 each contain 19 HTTP harness checks, a separate in-process seven-case approval suite and 16 timed HTTP approvals. Six protected cases per gate run showed no mutation. The one allowed case changed the cart. The gate alone has no stale-product denominator. Catalog drift was tested separately in the HTTP harness. The same fixtures were repeated three times.
- single records the four standalone checks. trial1 records an index conflict caused by duplicate expiry declarations. trial2, trial3 and standalone are developmental runs excluded from final results. tsc1.txt is the preliminary compiler output. The final type check exited zero with empty output in types.txt. measure-tests.txt, transactions.txt, monitor.txt and benchmark-checks.txt record the other local checks.
- bindings1 records the Git export with automatic line-ending conversion disabled, independent byte checks and a Bun adapter for native separators and path ordering. The adapter changes two modules in memory. Both transformed hashes are logged. One added byte invalidated the pin. The original core digest, 638 runner entries and 12 interfaces matched. The adapted suite passed 52/53 with exit 1. Historical reconciliation requires the missing original UPSTREAM_SOURCE_BINDING.json plus V1, V3 and V5 ledgers, observations and summaries. No replacement inputs were generated. Only an authentic original bundle can support a further run with --history-binding.
- To render a separate PDF using ReportLab 4.4.9, run `python -B evaluation/ebre/benchmark_extension/render.py evaluation/ebre/mongo_extension/MANUSCRIPT.md tmp/review.pdf`. Repeating the benchmark table analysis requires S2. No new model responses were generated.

## Application boundary and rollout

The application requires a dedicated random 32-byte CART_RELEASE_KEY encoded as 64 hexadecimal digits, a real session and a [transaction-capable MongoDB deployment](https://www.mongodb.com/docs/manual/core/transactions-production-consideration/). Keep the key private and stable across backend instances. The launcher supplies its own ephemeral value. The existing Compose default is standalone. It forwards the key but cannot commit approvals. The standalone test returned HTTP 503 and left the pending proposal and cart unchanged.

Check the unique active-cart index and TTL indexes for sessions and pending actions on existing databases. The schema now declares each expiry index once. No existing indexes were dropped or migrated. Re-stage unsigned proposals. Key rotation invalidates earlier proposals and receipt verification under the old key. A key ring and receipt retention policy are deployment work.

Approval binds the normalized catalog observation, exact cart proposal, principal, session and versioned cart. The write transaction checks session and catalog freshness through conflicting writes and consumes the pending action conditionally. Cart, receipt, audit and related records commit together. Recover an uncertain outcome by retrying the same action ID with the same session. A later read verifies the receipt and compares the current cart to the recorded post-state. A changed cart leaves historical evidence intact.

The guarantee assumes a trusted backend, private key, working indexes, retained receipts and cooperating versioned writes. It covers one action ID and one local cart addition. It does not cover user intent deduplication across IDs, stock reservation, payment, remote checkout, independent verification of provider responses or failover. The three runs used a single member each. Shared-product write contention contributes to the reported concurrent timings.
