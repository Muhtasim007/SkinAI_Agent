from pathlib import Path
import hashlib,json,shutil,zipfile,difflib,subprocess
A=Path(__file__).resolve().parent;R=A.parent.parent;S=A.parent/'detached_transport_adapter_20261128_001';C=A/'adapter';D=A.parent/'v53_deadline_closure_20261128_001/candidate'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):return json.loads(p.read_text())
def save(n,v):(A/n).write_text(json.dumps(v,indent=2)+'\n')
def md(n,s):(A/n).write_text(s.strip()+'\n')
b=load(C/'SOURCE_BINDING.json');assert all(sha(C/e['path'])==e['sha256'] for e in b['entries']);binding=b['aggregate']
assert hashlib.sha256(json.dumps(b['entries'],sort_keys=True,separators=(',',':')).encode()).hexdigest()==binding
old=load(S/'FILE_MANIFEST_SHA256.json');assert all(sha(S/e['path'])==e['sha256'] for e in old['entries'])
runtime=load(D/'RUNNER_SOURCE_BINDING.json');assert runtime['runnerSourceSha256']=='26a3397162c204660792f171699498861e317bd9c859ff042f890e1bf2a032cf';assert all(sha(D/e['path'])==e['sha256'] for e in runtime['entries'])
assert sha(S/'RUNNABLE_OFFLINE_TESTS/adapter.test.ts')==sha(A/'RUNNABLE_OFFLINE_TESTS/adapter.test.ts')
verify=load(A/'BASELINE_VERIFICATION.json');verify.update({'protectedPackagePostCheck':len(old['entries']),'postCheckMismatches':[],'frozenRuntimeEntriesPostChecked':len(runtime['entries']),'frozenValidatorFilesUnchanged':all(sha(C/e['path'])==sha(S/'adapter'/e['path']) for e in b['entries'] if e['path'].startswith('frozen_validator/')),'existing37TestSourceUnchanged':True,'correctiveDigest':binding});save('BASELINE_VERIFICATION.json',verify)
for log in sorted((A/'RAW_OFFLINE_TEST_LOGS').iterdir()):
 for p in (C/'logs'/log.name).glob('*.json'):shutil.copyfile(p,log/p.name)
final=load(C/'logs/final-suite/ADAPTER_TEST_RESULTS.json');target=load(C/'logs/final-targeted/TARGETED_RESULTS.json');red=load(C/'logs/red002/TARGETED_RESULTS.json')
assert final['passed']==37 and final['failed']==0 and target['passed']==14 and target['failed']==0 and red['failed']==5
operations=[]
for p in sorted((A/'RAW_OFFLINE_TEST_LOGS').glob('*/*.json')):
 x=load(p)
 if 'exitCode'in x:operations.append({'record':str(p.relative_to(A)),**x})
save('FINAL_TEST_RESULTS.json',{'adapterDigest':binding,'existingSuite':final,'targetedIntegritySuite':target,'fiveReproducedDefects':{'baselineRejected':0,'baselineIncorrectlyAccepted':5,'correctiveRejected':5,'correctiveIncorrectlyAccepted':0},'finalTypecheckExit':load(A/'RAW_OFFLINE_TEST_LOGS/final-type/type.json')['exitCode'],'operations':operations,'skipped':0,'blockedFocusedTests':0,'prohibitedOperations':{'liveRequests':0,'providerCredentials':0,'commerce':0,'database':0},'initialHarnessCorrection':'red001 used structuredClone preserving shared usage-object references. red002 uses actual JSON serialization as reviewed externally and reproduces all5. type001 retained a test-only assert.throws overload error; final-type passed.'})
shutil.copyfile(C/'logs/final-suite/schema.json',A/'EVIDENCE_SCHEMA_AND_SEMANTIC_VERIFIER/CANARY_EVENT_V3.schema.json')
shutil.copyfile(C/'logs/final-targeted/LOCAL_ATTESTATION_EXAMPLE.json',A/'SYNTHETIC_INTEGRITY_EVIDENCE/LOCAL_ATTESTATION_EXAMPLE.json')
shutil.copyfile(C/'logs/final-suite/valid-trace.json',A/'SYNTHETIC_INTEGRITY_EVIDENCE/VALID_TRACE_V3.json')
md('EXECUTIVE_SUMMARY.md',f'''# Targeted evidence integrity correction · 28 November 2026

All five independently reported evidence-verification defects were reproduced against the exact adapter digest954b0a0a4bb41c23be29190cc1b985aff8cda4c9ea3b3703d59c70e31f6c1100. Each tampered JSON trace was rehashed and incorrectly accepted. The separate corrective verifier rejects all five. Legitimate newly captured synthetic traces pass.

The final corrective adapter digest is `{binding}`. The existing37-control adapter suite passed unchanged,14 targeted integrity/attestation controls passed and strict TypeScript checking passed. Red-to-green logs and original source snapshots are included. No frozen C*/D runtime or V5.3 projection code was changed. Runtime digest remains26a3397162c204660792f171699498861e317bd9c859ff042f890e1bf2a032cf.

The correction enforces signed offline mode/test-authority/injected-origin consistency, phase-specific fact acquisition, cumulative fact immutability, dispatch-time permit validity and wall/elapsed chronology. TERMINAL can set only terminal outcome, release and safe error fields. HTTP/header/body/model/usage/projection/cost observations cannot be replaced there.

Capture binding is explicitly projection and capture-metadata binding. It does not commit to exact response bytes. A tested prospective local-recorder attestation signs the terminal chain/context and fresh custodian challenge. It supplies local anchoring under a separately trusted recorder key, with providerAuthenticated=false and responseBytesCommitted=false.

All five semantic defects are CLOSED in the tested offline scope. Source/security acceptance and one-request live activation remain pending. Live entry stays unconditionally disabled. PILOT_READY=false, canary_authorized=false and confirmatory_authorized=false.''')
md('FIVE_DEFECT_REPRODUCTION_AND_CLOSURE.md','''# Five retained regression scenarios

The runnable first five tests in RUNNABLE_OFFLINE_TESTS/integrity.test.ts create a valid signed synthetic trace, verify the baseline, serialize it as JSON, apply the isolated mutation, recompute the entire event hash chain and demand rejection. They invoke the actual exported verifySignedEvidence implementation. No provider request is involved.

| Regression | Original pinned source | Corrective source |
|---|---|---|
| Signed offline trace relabelled REAL_PROVIDER_HTTP with matching forged context | Incorrectly accepted | Rejected by signed-mode/domain/origin policy |
| Terminal HTTP status replaced with201 | Incorrectly accepted | Rejected by immutable ACK facts |
| Terminal response ID substituted | Incorrectly accepted | Rejected by immutable VALIDATION facts |
| Terminal usage and corresponding cost both changed | Incorrectly accepted | Rejected by immutable VALIDATION facts |
| Recorded DISPATCH moved after signed permit expiry | Incorrectly accepted | Rejected by dispatch-time authorization validation |

red002 is the authoritative five-defect baseline reproduction, with five failed rejection assertions and process exit1. green001 and final-targeted reject all five. red001 preserved an initial in-memory alias artifact: structuredClone retained a shared usage object across cumulative events, so its terminal mutation also affected VALIDATION. JSON serialization reproduces the independent review's exported-record conditions. The test oracle was unchanged.

Additional controls reject terminal request-ID/capture-binding substitution, terminal byte-count rewriting, usage introduced at BODY, backward wall time, inconsistent elapsed time, fabricated actual billing and an event after terminal. Execution Journal also rejects phase-inappropriate fact changes and any append after terminal. Local attestation accepts the trusted synthetic recorder and rejects a wrong challenge or public key.''')
md('EVIDENCE_SCHEMA_AND_SEMANTIC_VERIFIER/INTEGRITY_RULES.md','''# Evidence integrity rules

Source adapter/src/evidence.ts defines schema3.0_DETACHED_INTEGRITY, phaseChanges, validateFactTransition, verifyEvents and verifySignedEvidence. The exported JSON schema checks shape; these functions enforce cross-record semantics. Historical V2 artifacts remain unchanged. No old evidence is silently re-labelled V3.

INIT fixes null/not-observed defaults, source identity and disabled-controller/billing/commerce fields. GATED may introduce configuration, payload, authorization hashes and expected model. DISPATCH alone introduces injected origin, attempt1 and possible-dispatch state. ACK alone introduces status/request ID and acknowledgment state. BODY alone introduces byte count and complete receipt. JSON alone introduces parsed receipt. VALIDATION alone introduces returned identity, usage, projection/metadata binding, validation result and estimated cost. TERMINAL alone introduces terminal outcome, release and error. Any other changed cumulative field is rejected even if its event chain is rehashed. Source fields remain immutable throughout.

The Journal enforces permitted changes before changing its private state. Its events/state/start use ECMAScript private fields. Retrospective verification compares every cumulative observation to its preceding event. It validates the same fact acquisition rules, source/context binding, usage arithmetic, resource limits, null actual billing and terminal prerequisites.

A dispatch requires signed DEVELOPMENT_OFFLINE mode, SYNTHETIC_TEST_AUTHORITY and INJECTED_FAKE_HTTP origin in this candidate. A signed offline fixture cannot authenticate REAL_PROVIDER_HTTP evidence. Future accountable-live evidence is rejected here until a separately reviewed activation/source change explicitly defines that policy.

verifySignedEvidence validates the permit at GATED and at every recorded DISPATCH timestamp. Timestamps must parse, wall time cannot move backward, elapsed time cannot move backward, and wall versus monotonic deltas from INIT must agree within100ms. Clock discontinuity fails closed. This is consistency checking of locally captured timestamps, not authentication of real-world time or a hard execution deadline. Rewriting all timestamps/facts into a consistent fiction may still pass structural/semantic checks; use the separately trusted local attestation and external anchor to detect later changes.

Actual billing remains null. Token estimates are computed from accepted usage and configured rates; they are not invoices. A valid hash chain establishes internal binding, not factual authenticity. Legitimate V3 synthetic traces pass the unchanged37-control suite and targeted signed-baseline checks.''')
md('CAPTURE_BINDING_AND_LOCAL_ATTESTATION.md','''# Capture binding and prospective local anchoring

The existing formula remains digest(payloadSha256, projectionSha256, runtimeSha256, bodyBytes, requestId). It binds the safe projection and capture metadata. It is not a cryptographic commitment to the exact response byte stream. Distinct response bodies with identical safe projections and metadata can share this binding. No stronger exact-byte claim is made. Raw bodies, credentials, reasoning summaries and encrypted continuation values remain excluded from persistent evidence and from response-byte hashes.

adapter/src/attestation.ts implements attestLocalCapture and verifyLocalCaptureAttestation. After signed-authority and semantic verification, a locally trusted recorder key signs a statement containing the terminal event-chain head, event count, context hash and a fresh custodian challenge. That chain covers immutable response ID, usage and other safe event facts. The signed statement explicitly records providerAuthenticated=false and PROJECTION_AND_CAPTURE_METADATA_ONLY_NO_RESPONSE_BYTE_COMMITMENT. The verifier binds the expected challenge and the separately trusted recorder public key. Tests use only ephemeral synthetic keys.

For a prospective canary, the accountable custodian must register a unique one-request challenge and recorder public key before execution. The execution recorder obtains its private signing capability outside the canary request/configuration input. It signs the terminal safe evidence immediately after stopping, and sends the statement/head/challenge to an independently controlled append-only custodian record before a reviewer receives the package. The custodian rejects duplicate/unknown challenges and compares later exports against the accepted head. Private keys are never exported. Secure key provisioning, protected custody and that external receipt are acceptance/activation prerequisites; no such institutional service or genuine attestation is fabricated here.

This is local recorder attestation, not a provider signature or proof against a compromised recorder/host. A reviewer must not trust a public key merely because it accompanies a trace. A chain and self-signed statement alone cannot establish that provider bytes were received. No real-provider observation is authenticated by this offline-only candidate.''')
md('LIVE_ACTIVATION_AND_OWNER_CHECKLIST.md','''# Separately reviewed activation and consolidated decisions

The current public HTTPS send still throws LIVE_DISPATCH_DISABLED. The private #requestOnce helper remains inaccessible externally. executeOnce still blocks LIVE_CANARY and any real transport. No enable flag or manifest override was added.

The precise future change is a new, separately reviewed adapter composition entry that accepts only a protected pre-provisioned accountable execution trust root and recorder identity, verifies the exact accepted source/config/payload and one-request authorization, then invokes the existing one-shot HTTPS implementation through that authorization boundary. It must use a durable attempt store, real HTTP origin only from the trusted client, the same frozen local validation replay, safe terminal attestation and custodian anchoring. It must define signed ACCOUNTABLE_LIVE_AUTHORITY to REAL_PROVIDER_HTTP mapping and test that synthetic/replay evidence cannot enter it. Removing a throw or changing an origin label alone is insufficient. The frozen C*/D runtime remains outside this detached no-tool canary.

| Required decision | Attributable owner record |
|---|---|
| Corrective adapter digest/source acceptance | Name/role, exact digest, decision, date and authenticated record __________ |
| Security acceptance and caller/backend/deadline scope | Security owner and conditions __________ |
| Authentic execution authority trust root | Approved public-key fingerprint and custody/provisioning evidence __________ |
| Trusted recorder and external anchor | Recorder public key, custodian challenge/receipt process and protected key scope __________ |
| Actual API model and returned identity policy | Current authoritative evidence and chosen exact IDs __________ |
| Current pricing and full charge dimensions | Dated official evidence and approved rates __________ |
| Exact request payload | Approved exact byte hash and rights/safety review __________ |
| Input/output limits | Bound/tokenizer evidence and adequate output/reasoning budget __________ |
| Suitable timeout and cooperative semantics | Explicit value, expected latency and stop policy __________ |
| Financial ceiling | Approved USD maximum and reservation rationale __________ |
| One-request authority and expiry | Named authorizer, maximum1, source/config/payload binding, issued/expiry time, signature __________ |

No decision field is completed by this package. Source/security acceptance, human authority and external key custody cannot be replaced by test signatures. PILOT_READY=false, canary_authorized=false and confirmatory_authorized=false. No RQ2/RQ3 independent evaluation is authorized.''')
md('README.md','''# Run the focused offline correction

Use native macOS Bun1.3.14 and the existing local TypeScript5.9.2/Bun type dependencies. Provide adapter/node_modules as a link to existing dependencies. No install/download is part of this package. From this package root use unused labels:

    python3 run_offline.py fresh-type type
    python3 run_offline.py fresh-integrity targeted
    python3 run_offline.py fresh-suite suite

The wrapper executes the OS socket/private-file denial probe before every command, uses a clean environment and disables Bun env/config/install loading. Raw commands, stdout/stderr and actual exit codes are retained. Test states live only under adapter/artifacts and are excluded from the ZIP. The final14 integrity controls and existing37 adapter controls pass. The original37-test file is byte-identical to the predecessor package. Only the detached evidence semantics, local attestation module and a clarifying capture-binding comment changed; frozen V5.3 validator and controller code did not change.

The package contains red002's original defective source snapshot and the final corrected source. Those historical snapshots are evidence, not active modules. Adapter/SOURCE_BINDING.json describes the current source. No broad controller tests, model calls, credentials, database operations or commerce execution occurred. Real HTTPS/TLS behavior remains untested.

The supplied synthetic attestation example uses an ephemeral test recorder key. No private key is included. Original O01–O16, CIOS/247-of292, RQ1 historical replay, Skin Type V3.1 review and all historical ledgers/locks remain outside the correction. Missing original paid HTTP ledgers remain unresolved.''')
with (A/'MINIMAL_SOURCE_DIFF.patch').open('w') as f:
 for p in sorted((C/'src').glob('*.ts')):
  before=S/'adapter/src'/p.name
  if before.exists() and before.read_bytes()==p.read_bytes():continue
  f.writelines(difflib.unified_diff(before.read_text().splitlines(True) if before.exists() else [],p.read_text().splitlines(True),fromfile='baseline/src/'+p.name if before.exists() else '/dev/null',tofile='corrective/src/'+p.name))
# Original source snapshots and logs retained; export no generated latch/test state or installed dependency cache.
files=[]
for p in A.rglob('*'):
 if p.is_symlink() or not p.is_file():continue
 rel=p.relative_to(A)
 if {'node_modules','artifacts','__pycache__'}&set(rel.parts) or rel.parts[:2]==('adapter','logs'):continue
 if p.name in ['FILE_MANIFEST_SHA256.json','custodian-probe.txt']:continue
 assert not p.name.startswith('.env') and p.suffix not in ['.pt','.pth','.jpg','.png','.sqlite','.db']
 assert str(Path.home()) not in p.read_text(),p
 files.append(p)
save('FILE_MANIFEST_SHA256.json',{'algorithm':'SHA-256','selfExcluded':True,'entries':[{'path':str(p.relative_to(A)),'sha256':sha(p),'bytes':p.stat().st_size} for p in sorted(files)]})
zp=A.parent/'SKINAGENT_DETACHED_EVIDENCE_INTEGRITY_CORRECTION_20261128_001.zip'
with zipfile.ZipFile(zp,'x',zipfile.ZIP_DEFLATED) as z:
 for p in files+[A/'FILE_MANIFEST_SHA256.json']:z.write(p,str(p.relative_to(A)))
with zipfile.ZipFile(zp) as z:
 assert z.testzip() is None
 for e in load(A/'FILE_MANIFEST_SHA256.json')['entries']:assert hashlib.sha256(z.read(e['path'])).hexdigest()==e['sha256']
print(json.dumps({'zip':str(zp),'sha256':sha(zp),'adapterDigest':binding,'finalTests':51,'fiveDefectsClosed':True,'members':len(files)+1},indent=2))
