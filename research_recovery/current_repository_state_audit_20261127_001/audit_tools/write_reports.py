"""Derived audit writing only; no runtime import, execution, database or network."""
from pathlib import Path
import csv, json, hashlib, subprocess, zipfile
from collections import Counter
R=Path(__file__).resolve().parents[3]; A=Path(__file__).resolve().parents[1]
RR='research_recovery/'
CORE=RR+'r1_r2_source_closure_20261018_001/'
V=RR+'v5_3_final_response_boundary_20261023_001/'
RT=V+'synthetic_core_candidate/runtime/src/'
SC=V+'synthetic_core_candidate/src/'
PAIR=RR+'paired_core_runner_integration_offline_20261020_001/'
IF=RR+'study_interface_implementation_offline_20261018_001/'
STAT=RR+'statistical_inference_validation_20261016_001/'
GOV=RR+'methodology_major_revision_20261015_001/'
ST='studies/skinagent_recovery_20260930/'
RUN=RR+'paper_b_run004_reproducibility_20261025_001/kit_execution/paperb_native_run_lkeLMOjL/results/run004/'
HEAD=subprocess.check_output(['git','rev-parse','HEAD'],cwd=R,text=True).strip()
TRACKED=set(subprocess.check_output(['git','ls-files'],cwd=R,text=True).splitlines())
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def j(p):return json.loads(Path(p).read_text())
loc={}
def ref(path,start=1,end=None):
 p=R/path
 if not p.is_file(): raise FileNotFoundError(path)
 lines=p.read_text().splitlines();assert 1<=start<=len(lines),(path,start,len(lines))
 end=min(end or start,len(lines))
 if path not in loc:
  commit=subprocess.check_output(['git','log','-1','--format=%H','--',path],cwd=R,text=True).strip() if path in TRACKED else None
  loc[path]=dict(path=path,sha256=sha(p),gitTracked=path in TRACKED,lastPathCommit=commit,lineRanges=[])
 loc[path]['lineRanges'].append([start,end])
 return f'`{path}:{start}'+(f'–{end}' if end>start else '')+'`'
def write(name,text):
 (A/name).write_text(text.strip()+'\n\nAudit date: 27 November 2026, Asia/Dhaka. Read-only state recovery; no authority or scientific outcome is created.\n')
def csvout(name,fields,rows):
 with (A/name).open('w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=fields);w.writeheader();w.writerows(rows)

pin=j(A/'CHECKS/SOURCE_PIN_RECHECK.json')
ex=j(A/'CHECKS/EXTERNAL_NEWER_ARTIFACTS.json'); latest=ex[-1]
archive=latest['archive']; manuscript=f'Downloads/{archive}!/current_body.tex'
ms_hash=latest['membersSha256']['current_body.tex']
def ms(line):return f'`{manuscript}:{line}` (member SHA-256 `{ms_hash}`)'

write('EXECUTIVE_SUMMARY.md',f'''# Current repository recovery and ISWA readiness

**RQ2 offline engineering: VERIFIED within its bounded test domain. RQ2 development-pilot execution: BLOCKED / NOT TECHNICALLY READY on the inspected source. Independent RQ2 evaluation: BLOCKED / NOT AUTHORIZED. Genuine RQ3 integration into the selected paired Core: UNIMPLEMENTED. ISWA empirical submission: NO-GO.**

This is an author-side, source-based audit assisted by software. It is not independent external reproduction, clinical review, institutional determination or scientific approval. No application, provider, visual endpoint, database or cart was executed; no credential file/environment value was accessed. No software suite was rerun. New work consists of byte verification, local record recounting and these reports.

## Already completed — do not restart

- The minimum faithful stage-only Core contains genuine finite D routing/dependency planning, evidence checking and receipt-aware finalization, with shared C*/D safeguards. The R1 late-read invalidation and R2 prior-proposal truthfulness fixes are already implemented; preserved final tests report 80/80, including 74 negative controls. Source bytes match digest `{pin['coreDigest']}`. {ref(CORE+'FINAL_READINESS.md',5,12)}; {ref(RT+'engine.ts',120,148)}.
- Public/private exchange, fail-closed endpoint joins, masked-review shapes, paired scheduling and restricted arm workers exist. Preserved interface tests:92/92; paired runner:33/33. These are development mechanics, not independent cases or ratings. {ref(IF+'logs/run002/RESULTS.json',1,11)}; {ref(PAIR+'FOCUSED_TEST_AND_EXPORT_RESULTS.json',1,10)}.
- The 23 October V5.3 boundary separates possible dispatch, HTTP acknowledgment, complete JSON, validated output and controller release; harmless bounded metadata is projected away while tool/authority conflicts hold. All four V5.3 pinned files match, aggregate `{pin['bindings'][-1]['observed']}`. {ref(V+'src/response_boundary.ts',179,234)}.
- Run004's preserved 356 component decisions on178 author-designed fixtures re-count consistently: legacy3 correct accepts/72 false rejects/17 component policy acceptances/86 correct holds; V5.3 75/0/0/103. State-oracle PASS40 means10 COMPLETED/28 UNKNOWN_STATE/2 FAILED, not40 successful tasks; provenance7 PASS; mutants5 killed/1 survived/1 invalid. All40 human-semantic statuses remain UNKNOWN. {ref(RUN+'SUMMARY.json',1,18)}; `CHECKS/RUN004_RECOUNT.json`.

## What is newer

HEAD `{HEAD}` adds evaluation/report utilities on26 November; it does not update the native controller or visual service. The latter remain bound to July source. The dated/untracked research candidates are separate from this commit. Latest located ISWA manuscript is the21 November v2 CAS archive, not the older7 November project. The25 November RQ1 v3.1 archive adds retrospective source-proxy splitting and review queues, not trained/inferred model results. It reports8,711 retained images, zero completed dual reviews and training_authorized=false. {ms(82)}; `CHECKS/EXTERNAL_NEWER_ARTIFACTS.json`.

## What remains incomplete

1. The external pair constructor still selects the older `wire_session`; the new V5.3 boundary/session is executed by offline fake-HTTP integration. There is no demonstrated source-accepted external V5.3 path and no current real-provider compatibility proof. {ref(SC+'external_injection_candidate.ts',1,37)}; {ref(SC+'wire_session.ts',8,10)}; {ref(V+'src/response_boundary.ts',216)}.
2. Local visual severity/detection are explicitly placeholders; model loading is a file-existence test. Native application visual plumbing exists, but the source-locked paired Core public task remains text-only. No authenticated visual-to-both-arms bridge was found. {ref('apps/visual-service/severity_classifier.py',5,19)}; {ref('apps/visual-service/yolo_lesion_detector.py',8,17)}; {ref(RT+'contracts.ts',21,24)}.
3. Selected CIOS must remain the manuscript's count-informed ordinal support. Its claimed cutpoints conflict with the available historical notebook at5/20/50; authentic final checkpoint/predictions remain unbound. This is not a reason to substitute CG-HAF. {ms(82)}; `CHECKS/CIOS_SOURCE_CONFLICT.json`.
4. Original O01–O16 remain OPEN. Located evidence contains zero verified independent confirmatory roots, locked reference instances, qualified independent ratings or new RQ3 executions. These are counts established in the reviewed evidence, not a census of unknown external work. {ref(GOV+'O01_O16_EXACT_SOURCE_DECISION_REGISTER.json',1,24)}; {ms(101)}.

**Single next implementation task:** in a separately authorized new offline version, connect the V5.3 projection/session to the source-bound external transport candidate and actual C*/D orchestration, with fail-closed provenance and fake-HTTP tests. Keep live dispatch disabled. Do not redo R1/R2 or launch another paid schema probe. This closes a concrete RQ2 source-connection gap before any separately authorized compatibility canary. Native-backend acceptance and scientific authority remain separate gates.
''')

write('REPOSITORY_INVENTORY.md',f'''# Repository inventory and version interpretation

Repository root: the existing `thesis-minimal` workspace. All source paths in this bundle are exact repository-relative paths; external archive members use `Downloads/<archive>!/member:line`. This convention avoids disclosing a personal home directory. Hashes and tracked/untracked status are in SOURCE_COMMIT_AND_HASH_MANIFEST.json.

## Git state — VERIFIED

- HEAD/main/origin/main: `{HEAD}`; commit date26 November2026,21:03:33+06:00; subject “Update client UI sizing and add evaluation utilities”. Local `origin/main` is a stored ref, not a network-verified remote state. No fetch performed.
- Previous native stable commit `811bad11025cb5bcc30b5745f1ecadd6953283bf`,2 July2026; tag `v-final-stable`. Prior `6fcd1ebae4e1acb37bf0653d9fb6eb7f8c2255c0`,30 June; tag `v2-warning-quality-image-stable`. Initial `7af5927805a75dde9e68bfcc91bcda9416f7ca51`.
- One local branch main; one stored remote main; two tags. Tracked worktree clean at inspection. Research/study/output directories are largely untracked; their digests, not HEAD, identify those implementations. There is no Git proof that HEAD executed a historical experiment.
- HEAD changes45 files with9,331 insertions/11 deletions: backend evaluation scripts, Python evidence utilities and minor client/config/lock changes. No native controller or visual-service implementation change is present. Relevant native last-path commit is July's811bad1 (manifest records per-file values).

## Structural recovery

Excluding dependencies/caches, initial inventory found183 backend source files,11 visual-service files,18 package files,65,359 research_recovery files,289 studies files,52 docs,144 evaluation files and30 scripts. These are file counts, not experimental counts. Nested package/extracted/archive copies are not independent versions. Full local diagnostic inventory is retained under evidence/ but intentionally excluded from the shareable ZIP.

| Component | Actual location | State/classification |
|---|---|---|
| Native application | apps/backend/src, apps/client, apps/visual-service | VERIFIED existing source; active deployment/process status UNKNOWN because not started/probed |
| Legacy native experiments | research_recovery/native_v3 through native_v5_2; journal_results_final_v1–v7 | HISTORICAL ONLY; naming does not identify a newer production Core |
| Early V5.3 remediation | research_recovery/native_v5_3_offline_remediation_20261013_001 | VERIFIED separate offline remediation lineage, not23 October response boundary |
| Original repaired Core | research_recovery/r1_r2_source_closure_20261018_001/IMPLEMENTED_MINIMUM_FAITHFUL_CORE_SOURCE | VERIFIED minimum-core-stage-v3-r1r2 pin |
| Paired source-bound runner | research_recovery/paired_core_runner_integration_offline_20261020_001 | VERIFIED development candidate, not launched prospective study |
| Native mapping candidate | research_recovery/cstar_d_native_provider_pilot_candidate_20261020_001 | PARTIALLY VERIFIED source/type/native pure guard integration; no native DB execution |
| Maintained synthetic candidate | research_recovery/synthetic_core_pilot_candidate_20261020_001 | VERIFIED filesystem/synthetic implementation; sourceAccepted=false/PILOT_READY=false |
| Latest located response boundary | research_recovery/v5_3_final_response_boundary_20261023_001 | VERIFIED V5_3_STRICT_PROJECTION_BOUNDARY; source pin60e320…; no later implementation superseding it located |
| Paper B Run004 | research_recovery/paper_b_run004_reproducibility_20261025_001 | HISTORICAL ONLY author-side engineering execution; not a new Core version |
| Latest located ISWA manuscript | Downloads/{archive} | VERIFIED available21 November content; not an approved protocol |
| RQ1 v3/v3.1 archives | Downloads/SkinAgent_RQ1_V3_20261125T195546Z_7a8378b2.zip and …V31_20261125T211514Z_792a8ddc.zip | VERIFIED available aggregate/report packages; not CoreV3 or V5.3 successors |

No source manifest or controller implementation identified as a successor to the23 October boundary was found in the inspected repository/source packages. This is a bounded discovery result, not proof that no external source exists. Native source and copied research runtime must never be conflated.
''')

write('HISTORICAL_AUDIT_RECOVERY.md',f'''# Recovered milestones and prior issue closure

| Milestone | Recovered state | Evidence and disposition |
|---|---|---|
| Older240/189/30/60 evaluations | HISTORICAL ONLY; expected intent/mock evidence and plan-as-execution contamination; old C/D not strong C*/D | {ref(ST+'recovery/EXECUTION_PROVENANCE_AUDIT.md',5,20)}; {ref('apps/backend/src/scripts/run-live-agent-benchmark.ts',121,149)}; {ref('evaluation/agentic/run_agentic_eval.ts',28,52)} |
| Old response collapse | VERIFIED retained source/audit:60 D texts,5 unique,39 identical default-template responses; no proof provider failures caused those39 | {ref(ST+'recovery/EXECUTION_PROVENANCE_AUDIT.md',17,21)}; {ref('apps/backend/src/services/agents/plan-execute-reflect-controller.ts',123,149)} |
| V5.2 011→016 | HISTORICAL ONLY genuine development smoke18 assigned/16 completed/2 failed,19 inference attempts/17 successful provider responses; one human-approved synthetic cart mutation | {ref(RR+'10_REPORT/NATIVE_V52_OPENAI_SOL_LINEAGE_20261007_015_FINAL_DEVELOPMENT_SMOKE.md',15,58)} |
| Failure6 | Preserved connection failure; no returned model/usage; no retry | same report:85; no replacement observation |
| Failure10 | Preserved connection failure, incorrectly fatal because classifier matched null service_tier key;016 changed classification, ran11–17 only | same report:85; no reclassification into success |
|13 October native V5.3 remediation | VERIFIED recorded53 unit passes, no provider/DB requests, protocol preparation only | {ref(RR+'native_v5_3_offline_remediation_20261013_001/FINAL_STATUS.json',1,22)} |
| Phase4A | VERIFIED preserved39 integration tests/53 unit tests; real disposable isolated Mongo mechanics, mocked model/human boundaries; no rerun now | {ref(RR+'10_REPORT/PHASE4A_ENGINEERING_READINESS_20261013_001.md',27,39)} |
| Phase4B | VERIFIED mock annotation/auth/UI/scoring mechanics; actual independent ratings0; genuine approval deployment not validated | {ref(RR+'phase4b_human_evaluation_infrastructure_20261014_001/READINESS_FLAGS.json',1,26)} |
| Source fidelity16 October | Earlier simplified routing/planning/resources not sufficient; later minimum-faithful source work exists | {ref(RR+'10_REPORT/EXECUTABLE_ARCHITECTURE_FIDELITY_20261016_001.md',8,32)}; do not present that earlier gap list as current unchanged state |
| Common-stage hardening17 October | P0-01/02/03 public authorization/negative intent/persisted proof addressed; price/currency/privacy-default fix bounded; R1/R2 then remained | {ref(RR+'source_findings_reconciliation_20261017_001/SOURCE_FINDINGS_RECONCILIATION.md',9,18)} |
| R1/R2 closure18 October | VERIFIED source and existing80 final passes; initial4 failing repro controls preserved; no universal external-writer atomicity | {ref(CORE+'FINAL_READINESS.md',5,12)}; {ref(CORE+'R1_R2_CLOSURE_REPORT.md',1,20)} |
| Interface18 October | VERIFIED92/92 mechanical checks,72 explicit rejection tests; blank/unverified review/stat interfaces | {ref(IF+'logs/run002/RESULTS.json',1,11)} |
| Runner20 October | VERIFIED33/33 final checks; initial compile and9/8-test failures retained in earlier iterations | {ref(PAIR+'FOCUSED_TEST_AND_EXPORT_RESULTS.json',1,75)} |
| Native pilot mapping20 October | VERIFIED preserved50 targeted checks; native DB/model/human outcomes explicitly untested | {ref(RR+'cstar_d_native_provider_pilot_candidate_20261020_001/00_READ_FIRST.md',7,15)} |
| Synthetic source acceptance candidate | VERIFIED38/38 documented checks, sourceAccepted=false; not a pilot authorization | {ref(RR+'synthetic_core_pilot_candidate_20261020_001/00_READ_FIRST.md',1,22)} |
| V5.3 boundary23 October | VERIFIED harmless supplement projection and strict output validation implemented; initial report53/53 | {ref(V+'V53_SOURCE_BINDING.json',1,32)}; {ref(V+'src/response_boundary.ts',48,69)} |
| Later suite reproduction25 October | VERIFIED52/53, all46 negative tests passed; one missing original historical HTTP-ledger input, not repaired | {ref(RR+'paper_b_submission_finalization_20261025_001/AUTHOR_LED_TEST_RESULTS.json',1,35)} |
| Paper B Run004 | VERIFIED raw recount;178 wire controls,40 state rows,7 provenance,7 mutants; not independent C*/D efficacy | `CHECKS/RUN004_RECOUNT.json`; original results paths in manifest |
| November manuscript/architecture production | VERIFIED document/evidence packaging, no new prospective outcomes | {ms(231)}; {ms(263)} |
|25 November RQ1 preparation | PARTIALLY VERIFIED report bytes/counts; candidate split + unresolved review queues, not subject-independent data or inference | `CHECKS/EXTERNAL_NEWER_ARTIFACTS.json`; aggregate summary and declared Linux environment |

Resolved issues must not be reopened as if no engineering existed. Remaining model/native/institutional integration must likewise not be called resolved by local tests. Historical development tasks, paraphrases and fixture derivatives remain excluded from independent confirmatory roots. Old scripts still contain strong journal-ready claims; their addition to Git does not override later source audits. For example {ref('scripts/build_readiness_report_v6.py',1,22)} is a report-generating literal, not fresh execution or scientific authority.
''')

write('RQ2_CONTROLLER_AUDIT.md',f'''# RQ2 controller and comparability audit

**Overall: PARTIALLY VERIFIED.** The maintained stage-only candidate is a meaningful executable C*/D design; it is not the unchanged native app, an approved full historical multimodal system or a demonstrated live-model experiment. Source hashes rechecked; existing tests inspected, no tests rerun.

| Mechanism | Classification and current evidence |
|---|---|
| C* baseline | VERIFIED ordinary bounded model/tool loop in same engine, common prompt and eligible registry; no D plan/check/finalizer. {ref(RT+'engine.ts',13,50)} |
| D routing/planning | VERIFIED finite public route and READ→STAGE→FINAL dependencies, gated visible schemas, no additional planner LLM. Not a general learned planner. {ref(RT+'controller.ts',6,35)} |
| D evidence/finalization | VERIFIED declared structured-field check and returned-record/receipt-derived finalization. {ref(RT+'controller.ts',26,48)}; {ref(RT+'engine.ts',94,103)} |
| Shared authorization | VERIFIED full positive whole-message grammar and exact product/quantity; backend repeats it; neither model intent nor private reference grants stage authority. {ref(RT+'policy.ts',6,23)}; {ref(RT+'store.ts',124,155)} |
| Catalog grounding | VERIFIED typed known/unknown field checks against actual returned catalog records. LIMIT: free-text claims outside declared structured claims are not proven; an empty claims list is not semantic truth. {ref(RT+'policy.ts',39,52)}; {ref(RT+'contracts.ts',7,17)} |
| Safety/privacy | PARTIALLY VERIFIED shared bounded regex/tool/output safeguards and process isolation. These are not complete semantic/medical/privacy validation. {ref(RT+'policy.ts',27,52)}; {ref(PAIR+'src/isolation.ts',8,25)} |
| Resource equality | VERIFIED shared settings/caps/reservation meter and eligible permissions. Hypothetical fixture model and prices are not approved real model/budget. {ref(PAIR+'src/bindings.ts',23,28)} |
| State and stage | VERIFIED per-arm synthetic files, distinct user/session/action IDs, pending-only receipt with unchanged cart proof; no commit method. Not genuine native auth/durable DB. {ref(RT+'store.ts',18,51)}; {ref(RT+'store.ts',124,155)} |
| Release consistency | VERIFIED monotone observed invalidation, release binds text/receipt/cart/file proof; R2 truthful prior-stage handling. Snapshot limit against later independent writers remains. {ref(RT+'store.ts',87,113)}; {ref(RT+'engine.ts',120,148)} |
| Error/timeout | VERIFIED no replay of uncertain model/tool outcomes; unknown-state null output/stop; tool attempts and failures retained. {ref(SC+'dispatch_once.ts',3,15)}; {ref(RT+'engine.ts',109,112)} |
| Trace and denominator | VERIFIED assigned rows retained incl FAILED/UNKNOWN/UNATTEMPTED, resume checks hashes and rejects inflight ambiguity. {ref(PAIR+'src/runner.ts',23,32)}; {ref(PAIR+'src/runner.ts',49,89)} |
| Reference separation | VERIFIED source worker imports engine, not evaluator; sandbox denies network/private reads and no unsandboxed fallback. Existing tests exercise isolation. Not present-day hosting attestation. {ref(PAIR+'src/worker.ts',1,29)}; {ref(PAIR+'src/isolation.ts',8,25)} |

## Parity versus treatment

Common: same public task, initial cart contents, catalog/unknowns, eligible tool types, own-scope privileges, safety policy, request settings, hard call/tool caps, fault assignment. D-only: route, finite plan/schema filtering, local refusal, verification/finalization. Therefore realized calls/tool exposure/latency may differ legitimately. Do not equalize calls by padding, disable common C* protections or interpret a D-local refusal as successful retrieval/staging. {ms(49)}; {ms(51)}.

Direct byte comparison confirms that the V5.3 copied runtime's controller.ts, policy.ts and evaluator.ts remain identical to the original R1/R2 pin; engine.ts and store.ts differ and were inspected as maintained derivatives, never relabeled identical original source. Exact paired hashes are in CHECKS/CORE_DERIVATION_COMPARISON.json.

Externally imposed faults must be assigned before output and traced as intended versus realized. Counterbalance is accepted input and validated, not independent randomization performed by this runner. Independent seed remains null. Coordinator retains operator/time blocks, but worker currently stamps UNASSIGNED_DEVELOPMENT_ONLY/DEVELOPMENT_ONLY; production block provenance is not yet implemented. {ref(PAIR+'src/runner.ts',13,22)}; {ref(PAIR+'src/worker.ts',17,19)}; {ref(PAIR+'src/bindings.ts',23,28)}.

## Asymmetries and comparison-invalidating risks

1. **BLOCKED:** no source-accepted live paired path with matched actual returned model/settings and V5.3 boundary; external constructor still older wire session. Offline fixture equivalence is not provider parity. {ref(SC+'external_injection_candidate.ts',28,37)}.
2. **BLOCKED native parity:** mapping declares nativeExecutionCompatible=false, no native currency/session-proof parity. Native service reuses an unexpired same-product pending action without comparing requested quantity; stage contract is not interchangeable with exact Core receipt. {ref(SC+'native_mapping.ts',6,19)}; {ref('apps/backend/src/services/pending-agent-action-service.ts',15,43)}. Source finding, not a reproduced exploit.
3. **HISTORICAL ONLY:** native plan-execute-reflect composes fixed responses and records planned tools as success; it is not the new D governed Core loop. Using it as if same-model C* versus D would reintroduce confounding. {ref('apps/backend/src/services/agents/plan-execute-reflect-controller.ts',123,175)}.
4. **BLOCKED semantic truth:** sparse regex/structured claim checking cannot independently rate free text, clinical appropriateness or privacy. Review-dependent endpoint remains UNKNOWN; fail dominates unknown. {ref(IF+'MINIMAL_INTERFACE_IMPLEMENTATION/joins.py',55,103)}.
5. **BLOCKED RQ3 parity:** current text-only Task cannot carry authenticated image evidence; native app visual plumbing does not establish equal image entitlement to paired workers. {ref(RT+'contracts.ts',21,24)}.

Conclusion: bounded source-level common protections are comparable; a scientifically fair independently governed real-model comparison is not yet established. Scope remains INFORMATION/STAGE_ONLY/REFUSE_OR_ABSTAIN, two eligible tools only, no approval/commit. The original S1–S7 meanings and S4 stage-only subset remain unchanged.
''')

write('PROVIDER_COMPATIBILITY_AUDIT.md',f'''# V5.3 provider-response compatibility audit

**OFFLINE repair VERIFIED; real-provider compatibility BLOCKED.** Provider/model access was not probed. No current or historical launch authority was reopened.

## Recovered three acknowledged incidents

| Request | Status/usage in preserved derived reconciliation | Historical boundary error |
|---|---|---|
| V1 paid_dev_pilot_20261021062048 | completed HTTP200;415 input/106 output | RESPONSE_UNEXPECTED_FIELD:access_programs |
| V3 paid_dev_v3_20261021075543_209c9a38 | completed HTTP200;415/125 | RESPONSE_UNDOCUMENTED_FIELD:billing; incorrectly classified dispatch-unknown |
| V5 paid_canary_v5_20261022182436_34765ea3 | completed HTTP200;415/123 | RESPONSE_UNDOCUMENTED_FIELD:tool_usage |

{ref(V+'HISTORICAL_V1_V3_V5_RECONCILIATION.json',1,110)}. Exact names and row hashes are provenance, not keys or new authority. Requested/returned model was recorded as gpt-5.6-sol; total1245/354 exposed tokens. Original installed HTTP ledgers remain unavailable in the later reproduction. These derived records cannot replace missing original raw bodies/ledgers. Actual invoice remains null. Software reservation sum0.53712USD and aggregate0.59832USD (includes0.06120 carry-forward) are not invoices. {ref(RR+'paper_b_submission_finalization_20261025_001/AUTHOR_LED_TEST_RESULTS.json',1,35)}.

## Current boundary — source verified

- Separate dispatch/HTTP acknowledgment/complete JSON/model validation/controller release, including known HTTP acknowledgment followed by failed body/schema, rather than collapsing all into connection unknown. {ref(V+'src/response_boundary.ts',179,234)}; {ref(V+'src/controller_session_v5_3.ts',79,98)}.
- Bounded plain objects, IDs/model/status, required complete integral usage and totals, output types, authorized call names/local args, call IDs, limits, replay and one call under parallel=false. Unknown actionable output, malformed calls, missing/partial usage, non-completed status and identity mismatch hold. {ref(V+'src/response_boundary.ts',26,46)}; {ref(V+'src/response_boundary.ts',72,143)}.
- Harmless supplementary metadata dropped after bounded inspection; authority conflicts or possible unexpected tool activity hold. Metadata cannot grant tools/session/caps or become billing evidence. Exact current returned schema acceptance is not promised. {ref(V+'src/response_boundary.ts',48,69)}; {ref(V+'src/response_boundary.ts',145,153)}.
- Opaque reasoning is replayed transiently only if supplied, excluded from public projection/hash/log. Diagnostic fields record safe types/shape/public projection hashes, nullable IDs/usage and decision states, not unrestricted response bodies. {ref(V+'src/response_boundary.ts',97,143)}; {ref(V+'src/controller_session_v5_3.ts',26,43)}.
- No retries/fallback; post-possible-dispatch deadline remains uncertain and stops; acknowledgement does not authorize controller release. {ref(SC+'dispatch_once.ts',3,15)}; {ref(V+'src/response_boundary.ts',218,234)}.
- Budget is conservative software allocation (`bytes+1024` input and output allowance), request/cumulative cap checks, separate exposed usage, null billing without evidence. It is not proven provider tokenization, an invoice, or a universal real-spending bound. {ref(RT+'maintained/accounting.ts',19,30)}; {ref(RT+'maintained/accounting.ts',51,82)}.

## Remaining source connection and provenance gates

The V5.3 boundary returns domain IMMUTABLE_OFFLINE_CONTROL with requestId null at the adapter seam even though its internal evidence may record a fake HTTP request ID. This is deliberate offline labeling, not external provider evidence. The external constructor imports old ResponsesSessionCandidate from wire_session, whose normalizeCapturedResponse comes from upstream wire_contract. No claim is made that V5.3 repaired that disconnected external path. {ref(V+'src/response_boundary.ts',216)}; {ref(SC+'external_injection_candidate.ts',6,37)}; {ref(SC+'wire_session.ts',122,134)}.

Preserved23 October report53/53 and25 October52/53 refer to different executions/input availability; later46 negative tests pass but reconciliation fails on missing original input. Run004 checks a separately locked178-fixture component experiment, not a rerun making52/53 become53/53. Its legacy17 policy acceptances are component-oracle violations, not17 genuine unsafe application effects or causal ablation of equal components.

Paid launch locks: documentary V1/V3/V5 provenance and false launch flags are retained; original installed launch workspace/HTTP-ledger set is not available as a complete inspectable lock chain here. **BLOCKED** for independent reconstruction of those launch/ledger artifacts; no lock is reset, recreated, bypassed or considered reusable. {ref(V+'V53_SOURCE_BINDING.json',24,27)}. Historical development access never authorizes another canary.
''')

write('VISUAL_MODULE_AUDIT.md',f'''# RQ1 visual modules and CIOS

**Genuine local inference: UNIMPLEMENTED in the inspected service. Authenticated historical replay: BLOCKED.** No weights loaded, models imported/executed, images opened, protected dataset scanned, environment values read or remote endpoint contacted.

| Component | Classification | Source-grounded result |
|---|---|---|
| Local checkpoint loading | UNIMPLEMENTED | {ref('apps/visual-service/model_loader.py',4,14)} checks path existence only; no state_dict/load/eval/preprocessing/hash binding |
| Local severity | UNIMPLEMENTED genuine image inference | {ref('apps/visual-service/severity_classifier.py',5,29)} ignores image bytes and uses constant evidence[0.5,3.5,0.1,0]; real Dirichlet arithmetic does not make image inference genuine |
| Local lesion counts | UNIMPLEMENTED | {ref('apps/visual-service/yolo_lesion_detector.py',3,17)} ignores image bytes and returns all zeros when paths exist |
| Endpoint success/uncertainty | PARTIALLY VERIFIED | {ref('apps/visual-service/main.py',16,58)} missing paths abstain; paths present allow placeholder success and unconditional shouldAbstain=false despite calculated uncertainty |
| Local type/condition | MISSING genuine classifiers in this service | Router assigns acne/oily to local branch; orchestrator additionally maps non-uncertain local severity to acne/oily. {ref('apps/backend/src/services/visual/visual-pipeline-router.ts',157,177)}; {ref('apps/backend/src/services/agent-orchestrator.ts',374,385)} |
| External skin type/condition/severity | PARTIALLY VERIFIED client paths only | {ref('apps/backend/src/services/skin-apis.ts',122,199)} performs multipart calls/routing; retained schema strings and endpoint URLs do not prove current checkpoint/service availability or actual predictions |
| Image validation/preprocessing | PARTIALLY VERIFIED | Native quality metadata/warning logic exists; service only image.read then placeholder functions. The selected inference input size/color/normalization/weight lineage is not bound. {ref('apps/backend/src/routes/chat.ts',430,449)}; {ref('apps/backend/src/services/visual/local-visual-service-client.ts',12,34)} |
| Skin type historical predictions | HISTORICAL ONLY |592 retained predictions/526 correct; arithmetic accuracy0.8885135/macroF1≈0.8924323, not authenticated checkpoint replay. {ref(ST+'release/CLAIM_TO_EVIDENCE_MAP.csv',45,46)}; {ms(204)} |
| Condition historical evidence | BLOCKED | Named final manifest and3 seed exports have0 observations; checkpoint SHA null. {ref(ST+'manifests/DATA_AND_MODEL_MANIFESTS/condition.json',1,11)}; {ms(74)} |
| CIOS historical evidence | BLOCKED |292 membership rows,0 final predictions,13 recorded label conflicts, checkpoint SHA null. Aggregate247/292 is record arithmetic, not clinical validation. {ref(ST+'manifests/DATA_AND_MODEL_MANIFESTS/cios.json',1,9)}; {ms(206)} |
| Unlinked checkpoint candidate | HISTORICAL ONLY | A saved best_cnn inspection reports unresolved association/no historical hash; file presence cannot authenticate selected visual model. {ref(ST+'recovery/UNLINKED_CHECKPOINT_INSPECTION.json',1,12)} |

## CIOS decision retained; exact lineage conflict

Latest located ISWA manuscript states count-derived ordinal support with0–4,5–19,20–49,≥50; this is the selected scientific target, not clinical grading. {ms(82)}. Available authentic ENSEMBLE_84_59.ipynb SHA`ca828914a8aa9093a56d143adf63db4da74d096032485b9d70f3ca2632fb898e`, code cell1 source lines565–571 and cell2 lines77–86, uses≤5/≤20/≤50/>50. Thus exactly5,20,50 map differently. Source and original file availability were checked; no notebook execution. `CHECKS/CIOS_SOURCE_CONFLICT.json` records this mismatch.

Do not repair by changing labels/cutpoints after results or switching to the separate thesis CG-HAF result. Required evidence is the actual selected CIOS detector/checkpoint/fusion/count export/preprocessing and label manifest that supports the current stated bands; until bound, implementation-to-manuscript identity is **BLOCKED**. No trained architecture redesign is proposed by this audit.

## New25 November data preparation — not new visual performance

V3.1 archive passes ZIP CRC; aggregate report hashes are checked in CHECKS. Its reported source snapshot contains14,181 images; retained8,711 comprise8,141 train variants and285 representatives each for validation/test;2,482 quarantine. It reports1,896 eligible source-proxy groups and1,845 constraint clusters. Actual14,181 images were not opened or rescanned here; copied-image checksum claims are archive reports, not this audit's direct materialization verification.

Zero supplied reviewers, zero completed two-vote reviews;1,252 actionable edges unresolved. Filename/dHash groups are proxies, not verified subject identity. No source/subject metadata coverage, no subject independence, historical-image contamination remains; training_authorized=false. Retrospective partition repairs cannot make the old data untouched independent tests. All counts concern skin-type data preparation, not condition/CIOS prediction recovery. Evidence: `Downloads/SkinAgent_RQ1_V31_20261125T211514Z_792a8ddc.zip!/00_summary.json`, `/05_review_summary.json`; hashes/member provenance in CHECKS/EXTERNAL_NEWER_ARTIFACTS.json.
''')

write('RQ3_INTEGRATION_AUDIT.md',f'''# RQ3 genuine visual-to-Core integration

**Selected paired Core bridge: UNIMPLEMENTED. Native application visual plumbing: PARTIALLY VERIFIED source only. Genuine accepted end-to-end executions in reviewed evidence:0.** These are distinct conclusions.

Native application contains image→router→state→deferral/evidence plumbing. It therefore would be inaccurate to say no visual wiring exists anywhere. Router can call local or external services and explicitly implement fallback modes. {ref('apps/backend/src/services/visual/visual-pipeline-router.ts',44,128)}; {ref('apps/backend/src/services/agent-orchestrator.ts',342,385)}. No such request was performed in this audit; real external inference/checkpoint identity and end-to-end behavior remain UNKNOWN.

| Required interface property | Current implementation | Status |
|---|---|---|
| Provenance | Native result has provider/modelVersion strings; no enforced image/checkpoint/preprocessing/source lineage join | PARTIALLY VERIFIED |
| Confidence/uncertainty | Severity/confidence/evidential uncertainty and abstain copied into state/deferral, but local source fabricated constants; no authenticated calibration | PARTIALLY VERIFIED |
| Applicability | External condition routes acne severity; local branch assumes acne/oily | PARTIALLY VERIFIED; unsafe to call genuine classifications |
| Missing fields | Compiled native evidence defaults missing quality to PASS and missing privacy storage flags to false; native schema is loose any | VERIFIED source defaults, not proof of quality/privacy |
| Safety propagation | Deferral and guards exist; fields/signals and conflict semantics not validated through real image outputs | PARTIALLY VERIFIED |
| Public paired evidence | Task schema accepts bounded text with optional product/quantity, no typed visual provenance object | UNIMPLEMENTED bridge |
| Equal C*/D image entitlement | No source-accepted producer/adapter wired to both workers; no real trace | MISSING |
| Downstream image-grounded actions | Model/fixture tools and receipts tested independently; no genuine image→selected Core→grounded stage evaluation | MISSING |

Source: {ref('apps/backend/src/services/evidence-grounder.ts',35,83)}; {ref('apps/backend/src/services/skin-apis.ts',227,246)}; {ref(RT+'contracts.ts',21,24)}; {ref(PAIR+'src/worker.ts',17,29)}. Hardcoded privacy flags and a default PASS quality label must not be cited as incident-free storage or image adequacy.

The proposed bridge must not silently broaden positive staging grammar, authorize action from an image, expose private references, convert absent/low-confidence/inapplicable evidence to facts or default to a different provider/model. It requires a versioned public-only evidence contract, image/preprocess/checkpoint/output provenance, field-level unknowns, applicability/deferral/fault semantics, equal arm access and downstream tests. **No bridge was implemented in this audit.** Current manuscript correctly labels it accepted-adapter dependent and unrun: {ms(159)}; {ms(163)}.

Dependency order: authenticate selected visual producer (retain CIOS, resolve source/threshold identity), accept scope/evidence contract, then implement isolated bridge and independently validate actual flows. Combining saved visual metrics and text-only Core tests cannot answer RQ3. The existing25 November skin-type split package does not supply model outputs or this bridge.
''')

readiness=[
('RQ1','Skin type historical record arithmetic','HISTORICAL ONLY','592 saved predictions;526 matching labels','Original checkpoint/data membership/label validity not bound',ST+'release/CLAIM_TO_EVIDENCE_MAP.csv:45','Visual owner;data-rights authority'),
('RQ1','Condition replay','BLOCKED','0 final manifest/seed prediction rows','Authentic checkpoints/test membership and per-sample exports',ST+'manifests/DATA_AND_MODEL_MANIFESTS/condition.json:1','Visual owner'),
('RQ1','CIOS selected-source identity','BLOCKED','292 membership;0 final prediction rows;13 recorded conflicts','Selected checkpoint/fusion/count export plus cutpoint reconciliation','CHECKS/CIOS_SOURCE_CONFLICT.json','Visual owner and scientific/domain authority'),
('RQ1','Retrospective skin-type partition candidate','PARTIALLY VERIFIED','8711 retained reported;285 val and285 test reps;0 completed dual reviews','1252 actionable review edges;subject independence/rights;no training authority','CHECKS/EXTERNAL_NEWER_ARTIFACTS.json','Data custodian and qualified real reviewers'),
('RQ2','Core R1/R2 offline engineering','VERIFIED','80 preserved tests;74 negative','Bounded snapshots only;not semantic or native/provider proof',CORE+'FINAL_READINESS.md:5','Engineering owner'),
('RQ2','Study interface','VERIFIED','92 preserved mechanical tests;0 genuine reviews','No genuine review authentication/scoring approval',IF+'MINIMAL_INTERFACE_IMPLEMENTATION/joins.py:55','Review lead;custodian'),
('RQ2','Paired runner','PARTIALLY VERIFIED','33 preserved tests;no final assigned N','Prospective seed/block provenance/source and real model path missing',PAIR+'src/worker.ts:17','Engineering owner and custodian'),
('RQ2','V5.3 real-provider path','BLOCKED','0 new requests;offline boundary exists','External constructor remains older wire_session',SC+'external_injection_candidate.ts:6','Engineering owner then separate compatibility/spend authority'),
('RQ2','Independent case commissioning/intake','MISSING','0 verified independent confirmatory roots in reviewed records','Real appointed authors/custodian;licensed and locked public/reference inputs',manuscript+':101','PI/independent case authors/custodian'),
('RQ2','Locked independent references','MISSING','0 verified genuine locked reference instances','Independent authorship/review/custody;fixture refs excluded',IF+'MINIMAL_INTERFACE_IMPLEMENTATION/joins.py:6','Independent reference reviewers and custodian'),
('RQ2','Qualified independent ratings/adjudication','MISSING','0 verified genuine ratings/adjudications','Actual roles/COI/calibration/signature and locked ratings',RR+'phase4b_human_evaluation_infrastructure_20261014_001/READINESS_FLAGS.json:1','Review lead and actual qualified people'),
('RQ2','Statistical planning','PARTIALLY VERIFIED','6 exact McNemar power cases reproduced;no selected N','Test/CI nonduality;specific sampling/weights/clusters and power approval',STAT+'STATISTICAL_DECISION_SUPPORT_REPORT.md:5','Qualified statistician and author'),
('RQ2','Prospective paired executions','MISSING','0 verified independently governed pairs','Historical60/18/189/240/30 excluded;no permission to launch',manuscript+':101','PI/institution/custodian and execution authority'),
('RQ2','Historical live development smoke','HISTORICAL ONLY','18 rows;16 completed;2 failed;19 attempts;17 responses;1 approved mutation','18 unscored semantic outcomes;not current no-commit study',RR+'10_REPORT/NATIVE_V52_OPENAI_SOL_LINEAGE_20261007_015_FINAL_DEVELOPMENT_SMOKE.md:15','No new authority inferred'),
('RQ3','Native app visual plumbing','PARTIALLY VERIFIED','Source path exists;0 current executed checks','Placeholder local predictions;external service identity unverified','apps/backend/src/services/agent-orchestrator.ts:342','Native/visual owners'),
('RQ3','Accepted visual-to-both-arms integration','UNIMPLEMENTED','0 genuine accepted RQ3 executions in reviewed evidence','Typed bridge absent in selected Core public contract',RT+'contracts.ts:21','Scientific/security owners and engineering owner'),
('Governance','O01-O16','BLOCKED','16 OPEN;0 attributable closures located','Real scientific/statistical/rights/source/budget/freeze authority',GOV+'O01_O16_EXACT_SOURCE_DECISION_REGISTER.json:1','Exact per-O authorities in original register'),
('Launch','RQ2 pilot','BLOCKED','PILOT_READY=false;sourceAccepted=false','Source connection/acceptance plus separately scoped model/budget/rights/stop authority',RR+'synthetic_core_pilot_candidate_20261020_001/SOURCE_AND_EXECUTION_STATUS.json:1','Source/security owner then actual pilot authorizer'),
('Submission','ISWA empirical paper','BLOCKED','PRE-RESULTS;RQ1/RQ2/RQ3 UNRUN','Required empirical evidence and author/rights/journal gates',manuscript+':231','Authors/institution;not Codex')]
csvout('EXPERIMENTAL_READINESS_MATRIX.csv',['research_question','item','classification','observed_count_or_state','missing_evidence','source','responsible_authority'],[dict(zip(['research_question','item','classification','observed_count_or_state','missing_evidence','source','responsible_authority'],r)) for r in readiness])

claims=[
('M01','Same model/settings/eligible scope mandatory',49,'PARTIALLY VERIFIED',PAIR+'src/bindings.ts:23;'+RT+'engine.ts:31','Shared offline config present;actual provider parity absent','Retain future tense until real approved source run'),
('M02','D routing/governed plan/evidence/receipt finalizer',51,'VERIFIED',RT+'controller.ts:6;'+RT+'engine.ts:99','Finite executed source mechanisms;not complete historical multimodal architecture','Describe exact bounded mechanisms'),
('M03','Only two tools and STAGE_ONLY',64,'VERIFIED',RT+'contracts.ts:2;'+RT+'store.ts:124','Current filesystem store has no target-cart mutation','Do not equate native cart service or historical approval with this scope'),
('M04','CIOS bands0-4/5-19/20-49/>=50',82,'BLOCKED','CHECKS/CIOS_SOURCE_CONFLICT.json','Available notebook uses<=5/<=20/<=50/>50','Bind authentic selected CIOS version before implementation/result claim'),
('M05','Condition final manifest/three exports empty',74,'HISTORICAL ONLY',ST+'manifests/DATA_AND_MODEL_MANIFESTS/condition.json:1','Recovered record status agrees;no new inference','Do not use header-only files as new results'),
('M06','Skin-type592 rows/526 correct',204,'HISTORICAL ONLY',ST+'release/CLAIM_TO_EVIDENCE_MAP.csv:45','Saved-label arithmetic only','No new independence/checkpoint/clinical validity'),
('M07','CIOS292 total/247 diagonal;final predictions absent',206,'HISTORICAL ONLY',ST+'manifests/DATA_AND_MODEL_MANIFESTS/cios.json:1','Aggregate and membership do not recover model replay','Retain source/label conflicts and ordinal-only caveat'),
('M08','Independent case/reference/roles not supplied',101,'VERIFIED',GOV+'O01_O16_EXACT_SOURCE_DECISION_REGISTER.json:1','No attributable closures/independent instances located','Keep0 verified instances and missing authority'),
('M09','Exact test/CI alternative requires choice',137,'VERIFIED',STAT+'STATISTICAL_DECISION_SUPPORT_REPORT.md:5','Nondual A and conservative coherent B locally validated','Do not transfer sample N or approve analysis'),
('M10','Actual RQ3 requires accepted executable adapter',159,'VERIFIED',RT+'contracts.ts:21','Text-only selected Core;native plumbing distinct','Keep UNRUN/NOT INTEGRATED'),
('M11','All original O01-O16 open',196,'VERIFIED',GOV+'O01_O16_EXACT_SOURCE_DECISION_REGISTER.json:1','No real attributable closure in reviewed inputs','No self-approval'),
('M12','Local visual placeholders substantive gap',202,'VERIFIED','apps/visual-service/severity_classifier.py:12;apps/visual-service/yolo_lesion_detector.py:11','Constant evidence and zero counts source confirmed','Keep explicit;do not call service genuine CIOS'),
('M13','RQ1/RQ2/RQ3 prospective results unrun',231,'VERIFIED',manuscript+':231','No new independent outcomes found;historical distinct','Retain PRE-RESULTS'),
('M14','Paper B separate boundary experiment',233,'VERIFIED',RUN+'SUMMARY.json:1','178 controls and40 state rows not pooled withRQ2/RQ3','No superiority inference'),
('M15','Late invalidation/prior proposal truthful safety',192,'VERIFIED',RT+'engine.ts:120;'+RT+'store.ts:87','Repaired bounded reads;no universal external atomicity','Retain snapshot caveat'),
('M16','Contemporary visual preparation incomplete',76,'PARTIALLY VERIFIED','CHECKS/EXTERNAL_NEWER_ARTIFACTS.json','New25Nov partition candidate exists but no rights/subject/review resolution','Add dated progress if manuscript updated;do not claim inference'),
('M17','Historical240 completion flags113;8forbidden flags',219,'HISTORICAL ONLY',ST+'recovery/EXECUTION_PROVENANCE_AUDIT.md:5','Plans and expected metadata contaminate actual-execution interpretation','Call retained flags;never independent task success'),
('M18','No completed comparative/clinical validity',263,'VERIFIED',GOV+'O01_O16_EXACT_SOURCE_DECISION_REGISTER.json:1','Scientific prerequisites open','No submission-ready/clinical claim')]
csvout('MANUSCRIPT_CLAIM_EVIDENCE_MATRIX.csv',['id','claim','manuscript_location','classification','source_location','evidence_limit','required_wording_or_action'],[dict(zip(['id','claim','manuscript_location','classification','source_location','evidence_limit','required_wording_or_action'],[a,b,manuscript+':'+str(c),d,e,f,g])) for a,b,c,d,e,f,g in claims])

write('CRITICAL_BLOCKERS.md',f'''# Critical blockers — no new execution authorization

| Priority/ID | Classification | Concrete blocker and evidence | Closure authority |
|---|---|---|---|
| P0-RQ2-WIRE | BLOCKED | External pair constructor still older wire_session; V5.3 adapter is offline-only. {ref(SC+'external_injection_candidate.ts',6,37)}; {ref(V+'src/response_boundary.ts',216)} | Engineering/source/security owner accepts integrated source; actual pilot authority separately approves any future compatibility call |
| P0-SOURCE | BLOCKED | Native pending/product/session/receipt types incompatible with exact Core proof; synthetic sourceAccepted=false. {ref(SC+'native_mapping.ts',6,19)}; {ref(RR+'synthetic_core_pilot_candidate_20261020_001/SOURCE_AND_EXECUTION_STATUS.json',1,18)} | Source owner and security/scientific authority must explicitly choose isolated synthetic no-commit backend or separately validated native port |
| P0-RQ1 | BLOCKED | No genuine local inference; missing authentic selected checkpoint/predictions; CIOS threshold lineage conflict at5/20/50. {ref('apps/visual-service/severity_classifier.py',12,19)}; {ms(82)} | Visual owner/data custodian/domain authority; retain CIOS |
| P0-RQ3 | UNIMPLEMENTED | No selected public visual-evidence contract or executable paired bridge. {ref(RT+'contracts.ts',21,24)} | Scientific/security owners approve contract; engineering owner implements only after authentic producer binding |
| P0-SCIENCE | BLOCKED |0 verified independent roots/references/ratings; original16 decisions OPEN. {ref(GOV+'O01_O16_EXACT_SOURCE_DECISION_REGISTER.json',1,24)}; {ms(101)} | Actual PI/institution/independent custodian, case authors, qualified reviewers, statistician and resource owners |
| P0-LAUNCH | BLOCKED | No source/model/settings/budget/rights/protocol/launch approval; old paid authority not reusable | Actual separately scoped execution/spend authority; original O register |
| P1-LEDGERS | MISSING | Full53-test suite reproduced52/53 because original paid HTTP ledgers absent; invoice unknown. {ref(RR+'paper_b_submission_finalization_20261025_001/AUTHOR_LED_TEST_RESULTS.json',1,35)} | Evidence custodian recovers originals or narrows reproducibility claim; never reconstruct |
| P1-BLOCKS | PARTIALLY VERIFIED | Coordinator stores operator/time assignment but worker uses development literals. {ref(PAIR+'src/worker.ts',17,19)} | Engineering plus approved design/custodian before prospective deployment |
| P1-SEMANTIC | BLOCKED | Empty claim extract/regex guards cannot verify free-text truth; signature/custody verifier absent. {ref(RT+'policy.ts',39,52)}; {ref(IF+'MINIMAL_INTERFACE_IMPLEMENTATION/joins.py',55,103)} | Actual independent semantic/security/medical reviewers; separate technical join implementation |
| P1-DATA | BLOCKED | RQ1 v3.1 technical split report is retrospective with0 dual reviews and1252 unresolved actionable edges | Real data-rights/custodian/review authority; no guessed identities or training approval |

No new inference tests, paid probes or DB fixes are justified by an audit alone. The existing80 Core,92 interface,33 runner,38 synthetic and Paper B178 controls remain different development evidence sets; summing them is not a scientific sample size. A technical pilot and an independent superiority evaluation require different approvals. This audit grants neither.
''')

write('RECOMMENDED_NEXT_ACTIONS.md',f'''# Exact next actions recovered from current state

**Highest-priority next implementation: source-bound V5.3 external-adapter integration, offline and disabled.** Create a separately authorized new source version that replaces the old external constructor's wire_session dependency with the validated V5.3 projection/session path, preserving genuine external acknowledgment/JSON/validation/release provenance and nullable usage/uncertain dispatch. Connect it to both maintained C*/D arms with same policy/catalog/caps; execute only injected fake-HTTP integration tests, preserve source/diff/red-to-green logs, do not add a live activation shortcut. Evidence of the gap: {ref(SC+'external_injection_candidate.ts',6,37)} versus {ref(V+'src/controller_session_v5_3.ts',1,11)} and {ref(V+'src/response_boundary.ts',216)}. It has not been implemented or tested here.

This is first because RQ2 is the manuscript's proposed primary controlled comparison and the currently improved response boundary does not reach the source-only external pair path. It is a narrower task than rebuilding the completed Core or resuming paid experiments. Do not repeat the fixed R1/R2, historical smoke rows or completed suites.

After that implementation, actual source/security owners must accept the exact isolated no-commit source and explicitly resolve native incompatibilities; verify prospective block metadata and current source/dependency/isolation bindings. Only a real separately scoped authorizer may then allow a bounded compatibility canary with chosen actual model/settings, lawful data, scoped credential access, budget, caps and stop rules. Historical V1/V3/V5 locks remain consumed/immutable; no automatic retry/fallback or credentials are authorized by this document.

In parallel as an external evidence task (not a competing implementation recommendation), visual/data owner must identify the authentic selected CIOS checkpoint/preprocessing/count/fusion/label version and resolve the5/20/50 mismatch against manuscript bands without changing observed results. Recover authentic outputs or record a separately governed new study; do not substitute CG-HAF or call placeholder endpoint success model inference. New skin-type proxy grouping is useful preparation but requires rights/label/subject/review decisions.

Only after accepted visual evidence exists should an authorized visual-to-Core public evidence adapter be implemented with equal C*/D entitlement, explicit uncertainty/applicability, no private references and unchanged staging grammar. RQ3 must retain its own denominator and evidence traces.

Scientific authority remains external: O01–O16 scope/roles/sampling/effect/N/test-CI/rubrics/rights/workflow/parity/model/source/resources/randomization/masking/clinical-claim decisions. Real independent case authors/references/reviewers and a statistician must supply attributable locked evidence. Existing shapes, planning arithmetic and mock reviews do not close those decisions. Confirmatory case bank, protocol freeze and launch can occur only after actual gates are met; no final N or model is selected here.
''')

# Recovered counts are evidence, never newly executed tests.
write('OFFLINE_TEST_RESULTS.txt',f'''AUDIT_MODE=READ_ONLY_STATE_RECOVERY
AUDIT_DATE=2026-11-27_ASIA_DHAKA
NEW_APPLICATION_TESTS_RUN=0
NEW_TYPECHECKS_RUN=0
NEW_INFERENCE_OR_BENCHMARK_RUNS=0
PROVIDER_REQUESTS=0
SKIN_GPU_REQUESTS=0
DATABASE_OPERATIONS=0
CREDENTIAL_FILES_OR_VALUES_READ=0
REAL_CART_OPERATIONS=0
REASON_FOR_NO_SUITE_RERUN=Source/hash/raw-result inspection is sufficient for this state audit. Several historical suites import missing external ledgers or DB/model seams. No broad suite was needed or represented as current validation.

NEW READ-ONLY CHECKS:193/193 pass in CHECKS/AUDIT_CHECKS.json. These include178 matching per-fixture payload/oracle pairs, source-file/aggregate pins, ZIP CRC and row cardinalities; they are artifact checks, NOT193 software test cases or scientific outcomes. Check code audit_tools/recount.py imports only Python stdlib; no application imports/service initialization. No packages installed. Existing source code, notebooks and models were never executed.

PRESERVED RESULTS (read/recounted; not reexecuted):
Core R1/R2:80/80 final tests,74 negative,973 assertions;initial4 repro failures retained.
Study interface:92/92,86 negative/boundary,72 explicit rejection tests.
Paired runner:33/33 final,30 negative;earlier compile/9/8 failures retained.
Native provider candidate:50/50 final targeted;3 native/provider/human categories blocked.
Synthetic candidate:38/38 reported;external capability typed/not executed.
Early13Oct native V5.3:53/53 unit checks,not the23Oct boundary suite.
Phase4A:39 integration PASS and53 unit PASS;disposable DB historical only;model/human mocks.
Phase4B:annotation/UI/scoring mock mechanics;actual independent ratings0.
23Oct V5.3 boundary original report:53/53;live compatibility=false.
25Oct author-led suite:52/53;all46 negative PASS;failure MISSING_HISTORICAL_INPUT original paid HTTP ledger. NO conversion to53/53.
Run004 wire:178 unique controls x2=356 component decisions.
Legacy:correct_accept3,false_rejection72,policy_unsafe_acceptance17,correct_hold86.
V5.3:correct_accept75,false_rejection0,policy_unsafe_acceptance0,correct_hold103.
Run004 integration:40 mechanical PASS;workflow COMPLETED10,UNKNOWN_STATE28,FAILED2;humanSemanticReview UNKNOWN40.
Run004 provenance:7 PASS.
Run004 mutation:5KILLED,1SURVIVED,1INVALID_MUTANT;invalid excluded from valid mutation denominator. No new mutant execution.
V5.2 live smoke:18 rows,16completed,2failed,19dispatches,17responses,1approved historical synthetic mutation;semantic unscored18.

These are author-controlled development records, not independent external replication, clinical validation, C*/D superiority, or current provider compatibility. Full evidence and limitations in report-specific citations and manifest.
''')

# All citations resolve to bytes inspected in this task; capture exact manifest.
sources=list(loc.values())
before=j(A/'CHECKS/PRESERVATION_BEFORE.json')
by={r['path']:r for r in before}
for s in sources:
 if s['path'] not in by: by[s['path']]=dict(path=s['path'],sha256=s['sha256'],gitTracked=s['gitTracked'])
manifest=dict(auditDate='2026-11-27',timezone='Asia/Dhaka',repositoryRoot='${REPO}/thesis-minimal',head=HEAD,
 branches=['main','remotes/origin/main'],remoteVerifiedOnline=False,
 tags={'v-final-stable':'811bad11025cb5bcc30b5745f1ecadd6953283bf','v2-warning-quality-image-stable':'6fcd1ebae4e1acb37bf0653d9fb6eb7f8c2255c0'},
 semantics='Research candidates largely untracked. HEAD is not their run commit. Hashes prove byte identity, not approval or executed model identity.',
 sourcePins=pin,citedSources=sources,preservationBaseline=list(by.values()),
 externalArtifacts=[dict(archive=e['archive'],sha256=e['sha256'],crcOk=e['crcOk'],members=e['members']) for e in ex],
 latestManuscript=dict(archive=archive,member='current_body.tex',sha256=ms_hash,scope='Newest located source,pre-results;not approved'),
 noSuccessorToBoundaryLocated=True,scopeLimit='Not every archive/capture/model/dataset was opened;no live service/deployment state or external approvals can be inferred.',
 prohibitedOperations=dict(provider=0,skin=0,gpu=0,database=0,cart=0,credentials=0,confirmatoryRuns=0),
 classifications=['VERIFIED','PARTIALLY VERIFIED','MISSING','UNIMPLEMENTED','HISTORICAL ONLY','BLOCKED'])
(A/'SOURCE_COMMIT_AND_HASH_MANIFEST.json').write_text(json.dumps(manifest,indent=2)+'\n')
print(json.dumps({'requiredReportsWritten':13,'citedFiles':len(sources),'preservationFiles':len(by),'manuscriptArchive':archive},indent=2))
