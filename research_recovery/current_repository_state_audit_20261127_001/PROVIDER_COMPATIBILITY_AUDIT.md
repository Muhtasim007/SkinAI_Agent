# V5.3 provider-response compatibility audit

**OFFLINE repair VERIFIED; real-provider compatibility BLOCKED.** Provider/model access was not probed. No current or historical launch authority was reopened.

## Recovered three acknowledged incidents

| Request | Status/usage in preserved derived reconciliation | Historical boundary error |
|---|---|---|
| V1 paid_dev_pilot_20261021062048 | completed HTTP200;415 input/106 output | RESPONSE_UNEXPECTED_FIELD:access_programs |
| V3 paid_dev_v3_20261021075543_209c9a38 | completed HTTP200;415/125 | RESPONSE_UNDOCUMENTED_FIELD:billing; incorrectly classified dispatch-unknown |
| V5 paid_canary_v5_20261022182436_34765ea3 | completed HTTP200;415/123 | RESPONSE_UNDOCUMENTED_FIELD:tool_usage |

`research_recovery/v5_3_final_response_boundary_20261023_001/HISTORICAL_V1_V3_V5_RECONCILIATION.json:1–89`. Exact names and row hashes are provenance, not keys or new authority. Requested/returned model was recorded as gpt-5.6-sol; total1245/354 exposed tokens. Original installed HTTP ledgers remain unavailable in the later reproduction. These derived records cannot replace missing original raw bodies/ledgers. Actual invoice remains null. Software reservation sum0.53712USD and aggregate0.59832USD (includes0.06120 carry-forward) are not invoices. `research_recovery/paper_b_submission_finalization_20261025_001/AUTHOR_LED_TEST_RESULTS.json:1–32`.

## Current boundary — source verified

- Separate dispatch/HTTP acknowledgment/complete JSON/model validation/controller release, including known HTTP acknowledgment followed by failed body/schema, rather than collapsing all into connection unknown. `research_recovery/v5_3_final_response_boundary_20261023_001/src/response_boundary.ts:179–234`; `research_recovery/v5_3_final_response_boundary_20261023_001/src/controller_session_v5_3.ts:79–98`.
- Bounded plain objects, IDs/model/status, required complete integral usage and totals, output types, authorized call names/local args, call IDs, limits, replay and one call under parallel=false. Unknown actionable output, malformed calls, missing/partial usage, non-completed status and identity mismatch hold. `research_recovery/v5_3_final_response_boundary_20261023_001/src/response_boundary.ts:26–46`; `research_recovery/v5_3_final_response_boundary_20261023_001/src/response_boundary.ts:72–143`.
- Harmless supplementary metadata dropped after bounded inspection; authority conflicts or possible unexpected tool activity hold. Metadata cannot grant tools/session/caps or become billing evidence. Exact current returned schema acceptance is not promised. `research_recovery/v5_3_final_response_boundary_20261023_001/src/response_boundary.ts:48–69`; `research_recovery/v5_3_final_response_boundary_20261023_001/src/response_boundary.ts:145–153`.
- Opaque reasoning is replayed transiently only if supplied, excluded from public projection/hash/log. Diagnostic fields record safe types/shape/public projection hashes, nullable IDs/usage and decision states, not unrestricted response bodies. `research_recovery/v5_3_final_response_boundary_20261023_001/src/response_boundary.ts:97–143`; `research_recovery/v5_3_final_response_boundary_20261023_001/src/controller_session_v5_3.ts:26–43`.
- No retries/fallback; post-possible-dispatch deadline remains uncertain and stops; acknowledgement does not authorize controller release. `research_recovery/v5_3_final_response_boundary_20261023_001/synthetic_core_candidate/src/dispatch_once.ts:3–15`; `research_recovery/v5_3_final_response_boundary_20261023_001/src/response_boundary.ts:218–234`.
- Budget is conservative software allocation (`bytes+1024` input and output allowance), request/cumulative cap checks, separate exposed usage, null billing without evidence. It is not proven provider tokenization, an invoice, or a universal real-spending bound. `research_recovery/v5_3_final_response_boundary_20261023_001/synthetic_core_candidate/runtime/src/maintained/accounting.ts:19–30`; `research_recovery/v5_3_final_response_boundary_20261023_001/synthetic_core_candidate/runtime/src/maintained/accounting.ts:51–82`.

## Remaining source connection and provenance gates

The V5.3 boundary returns domain IMMUTABLE_OFFLINE_CONTROL with requestId null at the adapter seam even though its internal evidence may record a fake HTTP request ID. This is deliberate offline labeling, not external provider evidence. The external constructor imports old ResponsesSessionCandidate from wire_session, whose normalizeCapturedResponse comes from upstream wire_contract. No claim is made that V5.3 repaired that disconnected external path. `research_recovery/v5_3_final_response_boundary_20261023_001/src/response_boundary.ts:216`; `research_recovery/v5_3_final_response_boundary_20261023_001/synthetic_core_candidate/src/external_injection_candidate.ts:6–37`; `research_recovery/v5_3_final_response_boundary_20261023_001/synthetic_core_candidate/src/wire_session.ts:122–134`.

Preserved23 October report53/53 and25 October52/53 refer to different executions/input availability; later46 negative tests pass but reconciliation fails on missing original input. Run004 checks a separately locked178-fixture component experiment, not a rerun making52/53 become53/53. Its legacy17 policy acceptances are component-oracle violations, not17 genuine unsafe application effects or causal ablation of equal components.

Paid launch locks: documentary V1/V3/V5 provenance and false launch flags are retained; original installed launch workspace/HTTP-ledger set is not available as a complete inspectable lock chain here. **BLOCKED** for independent reconstruction of those launch/ledger artifacts; no lock is reset, recreated, bypassed or considered reusable. `research_recovery/v5_3_final_response_boundary_20261023_001/V53_SOURCE_BINDING.json:24–27`. Historical development access never authorizes another canary.

Audit date: 27 November 2026, Asia/Dhaka. Read-only state recovery; no authority or scientific outcome is created.
