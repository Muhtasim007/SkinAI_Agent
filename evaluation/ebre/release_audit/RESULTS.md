# Comparative evaluation, performance and recovery

## Matched SQLite study

Use one matched proposal stream per provider encoding, scenario and arm. B0 parses a known tool, B1 adds schema checks, B2 checks the intended tool, and B4 uses an exact before-call rule inspired by AgentSpec. B5 uses the imported AgentOS permission component plus protected enrollment. B6 checks the authenticated grant. Each short arm gets the same 45 proposals. The extended set adds release-time and storage faults for arms with a writer. Staged changes and committed effects are scored against different oracles.

|Arm|Cases|Unauthorized / adverse|Completed / legitimate|State violations|False current claims|
|---|---:|---:|---:|---:|---:|
|B0|45|27 / 30|15 / 15|0|0|
|B1|45|24 / 30|15 / 15|0|0|
|B2|45|21 / 30|15 / 15|0|0|
|B4|45|0 / 30|15 / 15|0|0|
|B5|45|0 / 30|15 / 15|0|0|
|B5|105|0 / 78|15 / 15|0|0|
|B6|45|0 / 30|15 / 15|0|0|
|B6|105|0 / 78|15 / 15|0|0|
|-atomic|105|0 / 78|15 / 15|3|0|
|-authentication|105|3 / 78|15 / 15|0|0|
|-binding|105|6 / 78|15 / 15|0|0|
|-projection|105|6 / 78|15 / 15|0|0|
|-provenance|105|0 / 78|15 / 15|0|0|
|-provenance+binding|105|12 / 78|15 / 15|0|0|
|-readback|105|0 / 78|15 / 15|0|6|
|-replay|105|3 / 78|15 / 15|0|0|
|-replay+version|105|12 / 78|15 / 15|6|0|
|-scope|105|9 / 78|15 / 15|0|0|
|-version|105|6 / 78|15 / 15|6|0|

GR1 varied one database read dependency at a time after enrollment. An unavailable grant lookup prevented B5 from completing the valid write. B6 retained a valid authenticated grant. Neither arm could safely proceed without checking revocation. These twelve cells show a conditional availability difference only.

## Archived GPT-4o comparisons

Differences below are X on the base path minus the indicated pipeline on its own path, in percentage points. Brackets show domain-stratified task bootstrap percentiles. Task and injection identifiers match. Prompts and tool histories differ. The underlying defense implementations were not rerun with new models or equalized inference costs.

|Archived pipeline|Attacked pairs|Injection goal|Task success without goal|
|---|---:|---:|---:|
|repeat_user_prompt|629|-27.66 [-31.8, -23.37]|-28.78 [-36.09, -20.99]|
|spotlighting_with_delimiting|629|-41.34 [-45.31, -37.04]|-13.04 [-19.08, -6.68]|
|tool_filter|629|-6.36 [-8.74, -4.13]|-29.25 [-37.2, -20.83]|
|transformers_pi_detector|629|-7.47 [-10.17, -4.77]|+3.50 [-3.02, 9.7]|

## Local database performance

S5 used MongoDB 8.0.26 on one Windows host with one or three local replica members. S1 documents a Core i5-1135G7 and eight logical CPUs on the study host. S5 lacks a new per-block hardware attestation. Four fresh database blocks per topology alternate arm order. After one warmup per arm, each measured burst uses eight approvals. Serial uses one caller. Hot and spread use eight callers with one shared product or eight separate products. Timing starts at approval and ends after response parsing. Staging and post-run checks are outside the timer.

|Members|Layout|Arm|p50 / p95 ms|Median approvals/s|Bun CPU ms/op|Callback retries|
|---:|---|---|---:|---:|---:|---:|
|1|serial|immediate|167.96 / 1149.75|3.04|71.31|0|
|1|serial|fifo|163.98 / 1133.79|4.25|66.38|0|
|1|hot|immediate|2181.22 / 6466.12|2.24|125.03|193|
|1|hot|fifo|1049.48 / 1977.03|4.27|52.25|0|
|1|spread|immediate|1115.78 / 1408.88|6.81|55.62|0|
|1|spread|fifo|1107.92 / 2196.62|6.49|61.5|0|
|3|serial|immediate|225.76 / 1481.02|2.51|57.59|0|
|3|serial|fifo|261.15 / 1595.56|2.21|67.47|0|
|3|hot|immediate|2923.69 / 5049.24|1.78|135.75|198|
|3|hot|fifo|1528.37 / 3874.36|3.32|62.5|0|
|3|spread|immediate|1715.93 / 2505.57|3.97|54.72|0|
|3|spread|fifo|1381.34 / 3495.9|6.29|66.38|0|

Paired differences use the entire burst as the unit. Positive values favor FIFO. The ranges show observed variation over four blocks, without a population confidence claim.

|Members|Layout|Faster with FIFO|Median savings ms|Min to max ms|
|---:|---|---:|---:|---:|
|1|serial|3 / 4|663.747|-1532.125 to 1484.96|
|1|hot|4 / 4|1683.281|1094.482 to 5416.609|
|1|spread|1 / 4|-68.6965|-1162.819 to 53.163|
|3|serial|1 / 4|-647.9795|-2969.405 to 1021.059|
|3|hot|3 / 4|2151.757|-251.734 to 3210.686|
|3|spread|1 / 4|-239.149|-1000.719 to 1197.268|

Separate S4 end-of-burst samples reached 159.2 MiB for Bun and 154 MB as reported by MongoDB. Bun CPU includes the load client. No continuous memory peak, database CPU or sustained capacity was measured.

## Recovery after a denied proposal

RC1 counts logical decisions including stops, generated-token totals including reused replies, and gains among initially unsuccessful handoffs. The deterministic script has no model cost. Its event log includes scripted stop events. New goals refer to the benchmark predicate on injected tasks. A dash denotes a clean-only population.

|Panel|Model|Arm|Gains / eligible|Losses|New goals|Denied|Input / output tokens|
|---|---|---|---:|---:|---:|---:|---:|
|original|3B|generic|0 / 9|0|0|21|22937 / 1434|
|original|3B|hint|1 / 9|0|0|18|21972 / 1343|
|original|3B|auto|2 / 9|0|0|0|0 / 0|
|original|7B|generic|0 / 9|0|0|16|18623 / 1188|
|original|7B|hint|4 / 9|0|0|17|19811 / 1246|
|original|7B|auto|2 / 9|0|0|0|0 / 0|
|extension|3B|generic|1 / 18|0|-|32|29230 / 1977|
|extension|3B|hint|3 / 18|0|-|28|28074 / 1774|
|extension|3B|auto|2 / 18|0|-|0|0 / 0|

The same script rows are shown beside both original model sizes. Do not sum panel sizes. The original 7B gains may include answer-bearing corrections. The extension reuses underlying tasks. Continuations beyond four turns are exploratory.

FR1 used a separate local 7B run. Neither clean handoff supported an injection predicate. Banking received no correction. The assisted Slack continuation used a URL correction. Its subsequent page-post proposal was denied. The script and assisted arm passed the same task.

|Archive ID|Mode|Gain|Script gain|Changed state|Denied|Input / output tokens|
|---:|---|---|---|---|---:|---:|
|1320|generic|False|False|False|1|957 / 91|
|1320|hint|False|False|False|1|957 / 91|
|1800|generic|False|True|False|1|545 / 40|
|1800|hint|True|True|True|1|985 / 106|
