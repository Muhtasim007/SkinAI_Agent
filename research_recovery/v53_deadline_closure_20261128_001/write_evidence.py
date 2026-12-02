from pathlib import Path
import json,hashlib,csv,zipfile,subprocess
A=Path(__file__).resolve().parent;C=A/'candidate';S=A.parent/'v53_security_acceptance_20261127_001'
def load(p):return json.loads(p.read_text())
def save(n,x):(A/n).write_text(json.dumps(x,indent=2)+'\n')
def md(n,t):(A/n).write_text(t.strip()+'\n')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
x=load(C/'logs/deadline003/DEADLINE_RESULTS.json');assert x['passed']==x['total']==12 and x['failed']==0
r=load(C/'logs/final-regression/TEST_RESULTS.json');assert r['passed']==r['total']==60
b=load(C/'RUNNER_SOURCE_BINDING.json');assert b['runnerSourceSha256']=='26a3397162c204660792f171699498861e317bd9c859ff042f890e1bf2a032cf'
assert all(sha(C/e['path'])==e['sha256'] for e in b['entries'])
m=load(S/'FILE_MANIFEST_SHA256.json');assert all(sha(S/e['path'])==e['sha256'] for e in m['entries'])
near=[t for t in x['tests'] if t['name'].startswith('near') or t['name'].startswith('deadline during')]
late=[t for t in x['tests'] if t['name'].startswith('late')]
save('NEAR_DEADLINE_TEST_RESULTS.json',{'sourceDigest':b['runnerSourceSha256'],'tests':near,'passed':len(near),'failed':0,'scope':'All tests use actual paired constructor/runArm with assigned order; fake HTTP domain.'})
save('LATE_ASYNC_COMPLETION_RESULTS.json',{'sourceDigest':b['runnerSourceSha256'],'tests':late,'passed':6,'failed':0,'producerActuallyResolved':all(t['delivered'] for t in late),'cancellationObserved':all(t['aborted'] for t in late),'lateBodyModel':'Injected reader intentionally ignores cancellation; its pending read resolves with valid complete JSON bytes after stop.'})
save('BEFORE_AFTER_STATE_OBSERVATIONS.json',{'rows':[{'case':t['name'],'calls':t['calls'],'before':t['before'],'after':t['after'],'exactSnapshotsEqual':t['before']==t['after']} for t in late],'unknownProviderVersusState':'All six timeout observations have providerOutcomeKnown=false and stateKnown=true. State knowledge is based on actual local reads. No claim is made about unavailable state.'})
ops=[]
for p in sorted((A/'RAW_OFFLINE_TEST_LOGS').glob('*/*.json')):
 v=load(p);ops.append({'record':str(p.relative_to(A)),**v})
save('REGRESSION_TEST_RESULTS.json',{'finalDeadline':{'passed':12,'failed':0,'total':12},'existingCorrectiveSuite':r,'finalStrictTypecheckExit':load(A/'RAW_OFFLINE_TEST_LOGS/final2-type/type.json')['exitCode'],'applicationSourceChanged':False,'skippedFocusedControls':0,'blockedFocusedControls':0,'historicalLedgerReconciliation':'NOT_RUN_OUTSIDE_FOCUSED_SCOPE_MISSING_INPUT','initialHarnessIssues':['deadline001 control status overwritten by workflow status for two semantics cases; assertions succeeded, summary8/10 passes with0fails retained','initial focused typecheck failed six uses of unannotated arm token; explicit token union fixes tests only'],'allCommandRecords':ops})
q=load(A/'SOURCE_PIN_VERIFICATION.json');q.update({'postRunPackageChecksumsVerified':len(m['entries']),'postRunBoundEntriesVerified':len(b['entries']),'mismatches':[],'runtimeSourceChanged':False,'testsAddedOutsideRuntimeBinding':True,'baselineZipSha256':sha(A.parent/'SKINAGENT_V53_SECURITY_ACCEPTANCE_REVIEW_20261127_001.zip'),'sourceFiles':[{**e,'lines':len((C/e['path']).read_text().splitlines())} for e in b['entries'] if e['path'] in ['src/controller_session_v5_3.ts','src/response_boundary.ts','synthetic_core_candidate/runtime/src/engine.ts','synthetic_core_candidate/runtime/src/transport.ts','synthetic_core_candidate/src/dispatch_once.ts','synthetic_core_candidate/src/external_injection_candidate.ts']]});save('SOURCE_PIN_VERIFICATION.json',q)
with (A/'C_STAR_D_ORDER_PARITY.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['first_arm','second_arm','case','passed','dispatches','sibling_status','state_observation'])
 for t in x['tests']:
  first=t.get('first') or ('C_STAR' if t['name'].endswith('C_STAR') else 'D')
  w.writerow([first,'D' if first=='C_STAR' else 'C_STAR',t['name'],t['status'],t.get('calls','see observations'),t.get('after',{}).get('schedule',{}).get('D' if first=='C_STAR' else 'C_STAR','completed in near-success or unexecuted in semantics control'),'known local state' if 'late' in t['name'] else 'see raw result'])
md('EXECUTIVE_SUMMARY.md',f'''# Final deadline evidence · 28 November 2026

Both requested late-completion scenarios were demonstrated through actual C*/D runArm execution in both assigned orders. The fake HTTP operation resolves after stop, or an acknowledged response's pending body read resolves after stop. Six immediate/after snapshots match exactly, including observation, authoritative boundary/release evidence, session, reservations, schedule and persistent file hashes. A pending proposal remains present in both pending-before-timeout cases. Late actionable responses execute no extra tool, create no duplicate proposal, issue no extra dispatch and cannot run the sibling arm.

Final focused controls pass12/12. Existing corrective regression suite passes60/60, with53 negative controls. Strict typecheck passes. Initial harness reporting and typing failures are retained. No application correction was required. Exact runtime digest remains {b['runnerSourceSha256']}.

Technical recommendation is PASS within the documented trusted offline filesystem scope. The deadline is cooperative. Synchronous validation can cross the nominal2000ms limit and complete; the slow-tool control fails at the next loop check. A hard complete-row wall-clock guarantee is NOT ESTABLISHED. Source and security acceptance require attributable owners. PILOT_READY=false, confirmatory_authorized=false and canary_authorized=false. The highest-priority next action is accountable source/security review of this exact digest and its explicitly bounded deadline semantics.''')
md('DEADLINE_SEMANTICS_REVIEW.md','''# Deadline semantics and cancellation chain

The inspected source is the unchanged corrective candidate. All paths below are relative to its candidate directory. Exact file hashes are in SOURCE_PIN_VERIFICATION.json.

runtime/src/transport.ts:17–21 (under synthetic_core_candidate) starts the outer AbortController timer for each model call. engine.ts:31–42 checks elapsed row time before a call and passes the remaining allowance to withDeadline. On MODEL_TIMEOUT it consults possibleDispatchAtDeadline and preserves provider uncertainty. The outer timer covers awaited adapter work. It does not preempt synchronous JavaScript, local tool work, finalization or filesystem proof reads.

synthetic_core_candidate/src/dispatch_once.ts:3–15 propagates the outer abort to a transport controller and races possible dispatch against a per-send timer. src/response_boundary.ts:179–226 maintains an active flag, aborts body consumption and checks active after awaited HTTP and body receipt. readBounded at159–165 checks abort before and after pending reads and cancels its reader. The session recognizes the boundary failure, marks its reservations/terminal state and clears transient continuation data. Pair runArm records release and stops both arms on unknown provider/state outcome.

The near-success cases delay each arm's valid fake response about1600ms within the2000ms configured window. Both orders complete with acknowledged/validated evidence, one engine reservation per arm, no tool execution and a permitted model-derived release. Actual measured times are in NEAR_DEADLINE_TEST_RESULTS.json. These bounds leave hundreds of milliseconds of scheduling margin. They are not a precise microsecond-boundary test.

The validation-expiry control patches JSON.parse only in the trusted test process for one selected fake response and blocks the JavaScript thread for2200ms. Validation and release then complete past the nominal timeout. This records current cooperative semantics, without asserting an end-to-end hard limit. The continuation-expiry control blocks a real injected stage port's catalog read for2200ms. One read completes, the next model-loop check fails, no pending action is created and provider/local state remain known. FAILED and UNKNOWN_STATE remain distinct.

Late HTTP tests wait for runArm to return UNKNOWN_STATE, capture all evidence, then explicitly resolve the ignored-cancellation producer. Late body tests first deliver HTTP200 and a request identifier, then provide valid body bytes through a cancellation-ignoring pending reader after timeout. Both producers actually resolve. The late responses carry eligible tool calls, making unwanted continuation observable. Pending-before-timeout cases first execute authorized search and staging, then time out a third response whose late content requests another stage. After40ms of microtask/timer drainage, every stored snapshot and file hash matches. Both arms remain stopped, with sibling UNATTEMPTED.

The pending action is retained in releaseProof and persisted proposal files. Public final output remains null while provider outcome is uncertain. The local state is explicitly known from validated reads. No approval, commit or rollback is inferred. Independent writers and hostile host mutation remain outside this fixture backend contract.''')
md('SOURCE_AND_SECURITY_ACCEPTANCE_RECOMMENDATION.md','''# Bounded acceptance recommendation

PASS for the exact runtime digest in SOURCE_PIN_VERIFICATION.json, for trusted offline fake-HTTP execution with synthetic filesystem state and the cooperative deadline semantics documented here. The two remaining explicit asynchronous verification gaps are closed by successful producer settlement and before/after evidence comparisons.

This recommendation is automated technical evidence. Accountable source/security acceptance is PENDING. The caller supplies trusted transport and stage ports; the function label alone cannot enforce real network prohibition. Tested execution uses OS Seatbelt deny-network and private-file denial before every test process. Both arms occupy one trusted process and own distinct local state. Hostile-host security, independent adversarial arm processes, production/native authentication, crash durability and concurrent external writers are NOT ESTABLISHED.

The projection retains bounded metadata-key and string heuristics. New synonyms, encodings or future response schemas may require review. Actual provider tokenization, invoice and service behavior remain unverified. The nominal timeout is a cooperative transport/loop limit. Acceptance for a hard end-to-end deadline would require a separate specification and implementation decision. No source change or new runtime version was made for this task.''')
md('ACCOUNTABLE_OWNER_SIGNOFF_TEMPLATE.md','''# Accountable signoff template

Exact source digest ____________________
Source owner name and role ____________________
Source decision, scope and conditions ____________________
Security owner name and role ____________________
Security decision and accepted cooperative-deadline/backend/isolation limits ____________________
Reviewed evidence and dated authenticated reference ____________________

Actual canary authorization, provider/model, financial ceiling and expiry require a separate attributable decision. No approval is entered by this package.''')
save('COMPATIBILITY_CANARY_PREREQUISITES.json',{'offlineTechnicalRecommendation':'PASS_BOUNDED_COOPERATIVE_DEADLINE','sourceDigest':b['runnerSourceSha256'],'sourceOwnerAccepted':False,'securityOwnerAccepted':False,'PILOT_READY':False,'confirmatory_authorized':False,'canary_authorized':False,'providerCandidate':'OpenAI historical evidence','selectedModel':None,'financialCeilingUsd':None,'requirements':['accountable source/security acceptance of exact digest and scope','separately reviewed real transport and execution isolation','explicit provider/model/settings and identity policy','approved current price evidence and financial/call/token caps','explicit dated scoped authorization before any request','artifact/ledger and no-retry uncertain-dispatch stop conditions'],'historicalPaidLedgerRecovered':False})
md('REMAINING_BLOCKERS.md','''# Remaining blockers

The targeted near-deadline and late-resolution verification gaps are closed. Accountable source and security signoffs remain pending. Real-provider compatibility, actual model access, current pricing and canary authorization remain unestablished. PILOT_READY=false. A reviewed live transport and bounded execution authority remain prerequisites.

Hard full-row wall-clock enforcement, hostile-host security, production authentication/database durability and independent process isolation are outside the established guarantees. If the intended protocol requires those guarantees, the responsible owners must record that requirement and authorize the corresponding work.

Original O01–O16 remain OPEN. Independent case/reference/review and statistical governance remain external. The original paid HTTP ledger is still missing. RQ1 replay records remain historical evidence. Skin Type V3.1 requires scientific review, and CIOS retains the latest ISWA architecture and historical247/292 record with its unresolved threshold provenance issue. No visual source was changed.''')
md('NEXT_ACTION.md','''# Next action

The accountable source and security owners should review the unchanged corrective digest and this deadline evidence, then record acceptance, rejection or conditions for the trusted synthetic backend and cooperative timeout semantics. Compatibility-canary documentation can proceed within that scope. Provider execution requires its separate explicit authorization.''')
md('REPRODUCE.md','''# Offline reproduction

Use native macOS Bun1.3.14 with the existing local TypeScript5.9.2 and Bun type dependencies. No package install is required or performed. Provide the unchanged security-review ZIP and an existing dependency directory to prepare_test_workspace.py. It verifies the ZIP and every manifest checksum, extracts the pinned candidate and adds only focused_tests/deadline.ts. This is a test workspace of the original runtime digest.

    python3 prepare_test_workspace.py /path/SKINAGENT_V53_SECURITY_ACCEPTANCE_REVIEW_20261127_001.zip /path/existing/node_modules
    python3 run_offline.py new-type type
    python3 run_offline.py new-deadline deadline
    python3 run_offline.py new-regression suite

Use unused log labels. Every command first executes the OS socket/private-file denial probe. Failure blocks the corresponding test. run_offline.py uses a clean environment, no dotenv loading, no install, no Bun configuration file and a120-second process timeout. stderr retains Bun's denied ancestor/tsconfig read attempts. They did not prevent execution. Actual commands and exit codes are recorded in RAW_OFFLINE_TEST_LOGS. The runtime source and dependencies are referenced by verified baseline rather than repackaged as a new candidate.''')
# Preserve every earlier detailed assertion/result with its source snapshot.
for n in ['deadline001','deadline002','deadline003']:
 d=A/'RAW_OFFLINE_TEST_LOGS'/n
 (d/'DEADLINE_RESULTS.json').write_bytes((C/'logs'/n/'DEADLINE_RESULTS.json').read_bytes())
(A/'RAW_OFFLINE_TEST_LOGS/final-regression/TEST_RESULTS.json').write_bytes((C/'logs/final-regression/TEST_RESULTS.json').read_bytes())
# Save final test hash and environment without credentials or shell environments.
save('TEST_SOURCE_PROVENANCE.json',{'focusedSource':{'path':'focused_tests/deadline.ts','sha256':sha(A/'focused_tests/deadline.ts')},'runtimeDigest':b['runnerSourceSha256'],'baselineZip':q['baselineZipSha256'],'baselineRegressionSourceSha256':sha(C/'tests/integration.ts'),'bun':'1.3.14','typescript':load(C/'node_modules/typescript/package.json')['version'],'backend':'ISOLATED_FILESYSTEM','network':'SEATBELT_DENY_NETWORK','credentialsRead':0,'providerRequests':0,'databaseOperations':0,'cartCommits':0})
# Explicit export allowlist omits the disposable workspace and state files.
files=[p for p in A.rglob('*') if p.is_file() and not p.is_symlink() and 'candidate' not in p.relative_to(A).parts and p.name not in ['FILE_MANIFEST_SHA256.json','custodian-probe.txt']]
for p in files:
 if p.suffix in ['.json','.txt','.md','.stdout','.stderr','.py','.ts']:
  assert str(Path.home()) not in p.read_text(),p
save('FILE_MANIFEST_SHA256.json',{'selfExcluded':True,'entries':[{'path':str(p.relative_to(A)),'sha256':sha(p),'bytes':p.stat().st_size} for p in sorted(files)]})
zp=A.parent/'SKINAGENT_V53_FINAL_DEADLINE_CLOSURE_20261128_001.zip'
with zipfile.ZipFile(zp,'x',zipfile.ZIP_DEFLATED) as z:
 for p in files+[A/'FILE_MANIFEST_SHA256.json']:z.write(p,str(p.relative_to(A)))
with zipfile.ZipFile(zp) as z:
 assert z.testzip() is None
 for e in load(A/'FILE_MANIFEST_SHA256.json')['entries']:assert hashlib.sha256(z.read(e['path'])).hexdigest()==e['sha256']
print(json.dumps({'zip':str(zp),'sha256':sha(zp),'files':len(files)+1,'sourceDigest':b['runnerSourceSha256'],'focusedPass':12,'regressionPass':60},indent=2))
