"""Read-only preservation checks and allowlisted source/evidence packaging."""
from pathlib import Path
import json,hashlib,shutil,csv,zipfile,subprocess,difflib
A=Path(__file__).resolve().parent;R=A.parent.parent;C=A/'adapter';D=A.parent/'v53_deadline_closure_20261128_001'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def load(p):return json.loads(p.read_text())
def save(n,x):(A/n).write_text(json.dumps(x,indent=2)+'\n')
def md(n,t):(A/n).write_text(t.strip()+'\n')
b=load(D/'candidate/RUNNER_SOURCE_BINDING.json');assert all(sha(D/'candidate'/e['path'])==e['sha256'] for e in b['entries'])
assert hashlib.sha256(json.dumps(b['entries'],sort_keys=True,separators=(',',':')).encode()).hexdigest()==b['runnerSourceSha256']
core=D/'candidate/synthetic_core_candidate/upstream_core';entries=[{'path':str(p.relative_to(core)),'sha256':sha(p)} for p in sorted((core/'src').rglob('*')) if p.is_file()];assert hashlib.sha256(json.dumps(entries,sort_keys=True,separators=(',',':')).encode()).hexdigest()==b['originalCoreSha256']
assert all(sha(D/'candidate/synthetic_core_candidate/interface'/n)==h for n,h in b['interfaceFiles'].items())
checks=[]
for path in ['v53_freeze_canary_decision_20261128_001','v53_deadline_closure_20261128_001','v53_security_acceptance_20261127_001']:
 root=A.parent/path;m=load(root/'FILE_MANIFEST_SHA256.json');assert all(sha(root/e['path'])==e['sha256'] for e in m['entries']);checks.append({'manifest':str((root/'FILE_MANIFEST_SHA256.json').relative_to(R)),'sha256':sha(root/'FILE_MANIFEST_SHA256.json'),'files':len(m['entries']),'mismatches':[]})
frozen=load(A/'FROZEN_RUNTIME_VERIFICATION.json');frozen.update({'postRunRuntimeEntriesVerified':len(b['entries']),'postRunCoreEntriesVerified':len(entries),'postRunCoreDigestComputed':b['originalCoreSha256'],'postRunInterfaceHashesVerified':len(b['interfaceFiles']),'protectedPackagesVerified':checks,'trackedWorktreeDiff':subprocess.check_output(['git','status','--porcelain','--untracked-files=no'],cwd=R,text=True)});save('FROZEN_RUNTIME_VERIFICATION.json',frozen)
src=load(C/'SOURCE_BINDING.json');assert all(sha(C/e['path'])==e['sha256'] for e in src['entries']);binding=src['aggregate']
final=load(C/'logs/run011-final/ADAPTER_TEST_RESULTS.json');assert final['passed']==final['total']==37 and final['failed']==0
history=[]
for log in sorted((A/'RAW_OFFLINE_TEST_LOGS').iterdir()):
 for p in log.glob('*.json'):
  v=load(p)
  if 'exitCode' in v:history.append({'record':str(p.relative_to(A)),**v})
 for file in (C/'logs'/log.name).glob('*.json'):
  shutil.copyfile(file,log/file.name)
summary={**final,'adapterSourceSha256':binding,'strictTypecheckExit':load(A/'RAW_OFFLINE_TEST_LOGS/run010-type/type.json')['exitCode'],'skipped':0,'blockedFocusedControls':0,'allOperations':history,'retainedFailureRuns':{'run003-entry-regression':'35/36 passed; runtime-accessible TypeScript private HTTPS helper','run008-utf8-regression':'36/37 passed; split BOM parsed as malformed JSON','run009-utf8-diagnostic':'36/37 passed; safe state diagnostics retained'},'scope':'Injected synthetic HTTP and local signed test authority under macOS network denial. No live transport or TLS execution.'};save('ADAPTER_TEST_RESULTS.json',summary)
save('AUTHORIZATION_GATE_TEST_RESULTS.json',{'tests':[t for t in final['tests'] if any(n in t['name'] for n in ['gate ','aborted','latch','restart','HTTPS','signed evidence'])],'actualHumanApprovalsCreated':0,'authority':'Ephemeral test Ed25519 key pairs and SYNTHETIC_TEST_AUTHORITY domain. No actual owner or provider credentials.'})
for n in ['valid-trace.json','headers_late.json','body_late.json']:
 shutil.copyfile(C/'logs/run011-final'/n,A/'SYNTHETIC_CAPTURE_VALIDATION_TRACES'/n)
shutil.copyfile(C/'logs/run011-final/schema.json',A/'EVIDENCE_SCHEMA_AND_SEMANTIC_VERIFIER/CANARY_EVENT_V2.schema.json')
md('EVIDENCE_SCHEMA_AND_SEMANTIC_VERIFIER/README.md','''# Evidence schema and semantic verifier

Schema version2.0_DETACHED replaces the draft's unconditional REAL_PROVIDER_HTTP origin and mandatory non-null expected model with origin NONE before dispatch and nullable expectedModel for unconfigured blocked plans. Actual provider and injected synthetic dispatch have distinct origins. LOCAL_VALIDATION_REPLAY is independent of transport provenance. Existing frozen validator diagnostics retain INJECTED_FAKE_HTTP and IMMUTABLE_OFFLINE_CONTROL labels.

The implementation is adapter/src/evidence.ts. validateShape applies every validation keyword used by the exported schema. verifyEvents enforces phase ordering, source/config/auth/payload binding, event hash chain, dispatch/ACK/body/JSON relationships, identity/usage/cost/projection requirements and terminal immutability. verifySignedEvidence additionally validates the signed permit and exact payload against an externally supplied trusted public key at the recorded gate time. Reviewers must supply the authorized trust root rather than accepting an arbitrary key offered with a trace. Log timestamps and key possession alone do not authenticate human identity or institutional approval.

No credential, response body, output text, encrypted content or raw error field exists in the event schema. Hashes cover approved request bytes and safe projection/state fields, excluding raw opaque content. A hash chain detects byte changes relative to its trusted root; it is not a provider signature. Actual billing is null in this canary contract and requires separate authentic billing evidence. Synthetic records remain engineering controls.''')
md('EXECUTIVE_SUMMARY.md',f'''# Detached transport candidate · 28 November 2026

The detached adapter, unchanged V5.3 capture-to-validation bridge, configuration gate, atomic filesystem attempt latch and evidence schema/semantic verifier are implemented. Final adapter source digest is `{binding}`. The frozen C*/D runtime remains `{b['runnerSourceSha256']}`. No C*/D regression campaign or controller change occurred.

Strict TypeScript checking passed. All37 focused offline controls passed under proven macOS socket/private-file denial. Retained failures led to two adapter corrections: the inactive HTTPS helper now uses ECMAScript runtime privacy, and incremental UTF-8 BOM normalization preserves exact captured byte bindings. Earlier source snapshots and failed logs are included.

The real HTTPS request implementation is source-complete behind an unconditionally disabled public method and inaccessible private helper. Its TLS behavior has not been exercised. executeOnce also rejects LIVE_CANARY mode and any real-provider transport origin before claiming an attempt. There is no live enable flag, environment loader, credential lookup or paid launcher. Test execution used injected transport and ephemeral signed synthetic authority only.

Offline safeguards PASS within the trusted-caller/local-filesystem scope. Source/security acceptance remains pending. Live activation requires separately reviewed source, approved model/settings/current prices/input bound/financial ceiling and an attributable time-bounded one-request authorization. PILOT_READY=false, canary_authorized=false and confirmatory_authorized=false.''')
rows=[
 ['Endpoint','Exact constant HTTPS URL and POST in contracts.ts; real_https.ts uses same constant','gate wrong endpoint and URL ambiguity','PASS_OFFLINE_SOURCE'],
 ['TLS and redirects','Node https.request rejectUnauthorized=true, TLS>=1.2, no redirect/retry client, agent=false;3xx capture denied','redirect; disabled HTTPS method','SOURCE_ONLY_TLS_NOT_LIVE_TESTED'],
 ['Authorization','Ed25519 permit binds config/payload, authority domain and absolute expiry; actual trust root supplied by accountable owner','missing/expired/invalid signature/config/hash tests','PASS_SYNTHETIC_AUTHORITY'],
 ['Live disable','Unconditional rejection in executeOnce and public HTTPS send; #requestOnce runtime private','alternate method and credential callback tests','PASS'],
 ['One-attempt','Atomic authorization-ID directory claim, fsync root, immutable marker; never removes consumed attempt','concurrent and restart/uncertain controls','PASS_LOCAL_FILESYSTEM'],
 ['ACK/body','Header event before bounded async body and complete JSON; error stages retained','body failure, malformed JSON, timeout and late producer','PASS'],
 ['UTF8/compression','Fatal incremental decoding, explicit leading BOM normalization,200000-byte maximum; reject non-identity compression before read','oversize, invalid UTF8, gzip/br denial, split UTF8/BOM','PASS'],
 ['Cancellation','Active flag before every observed step, abort/timeout, immutable terminal events','late headers and body actually settle after stop','PASS'],
 ['Validation bridge','One in-memory frozen validator replay, no controller or backend import; public projection/source/payload/capture hash join','model/usage/tool/replay tests','PASS_OFFLINE'],
 ['Privacy','Only bounded IDs/model/usage and safe fixed errors exported; no DTO/raw body/opaque persistence','opaque/error/callback redaction controls','PASS_TESTED_FIELDS'],
 ['Evidence','Strict schema plus signed-authority/phase/hash/identity/usage/cost semantics','rehash tampering, signature and terminal tests','PASS'],
 ['Resource reserve','Positive explicit limits/rates/financial ceiling and signed tokenizer evidence required; no current live defaults','missing model/cap and over-usage tests','PASS_CONDITIONAL_ON_APPROVED_INPUT_BOUND']]
with (A/'TRANSPORT_SECURITY_CONTROLS.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['control','implementation','evidence','status']);w.writerows(rows)
md('OWNER_DECISIONS_REQUIRED.md','''# Accountable decisions required

Source/security owners must review this detached source digest, permit trust-root provisioning, local attempt-store durability/isolation assumptions, disabled HTTPS path and capture/validation provenance. Ed25519 verification prevents unsigned changes relative to a trusted key. The composition root is trusted to provide the correct key, transport and latch root; these cannot be accepted from an untrusted execution request. Test keys and signed fixture records supply no actual approval.

The PI and source/security owners must accept the proposed synthetic pending-only study scope or resolve older atomic/native/hard-deadline wording. This detached no-tool canary requires no native backend integration. Frozen controller source is not changed.

Choose the actual API model and exact expected identity using current authoritative evidence, confirm medium reasoning/store=false/parallel=false/default tier compatibility, and select an output allowance and timeout suitable for that model. The earlier2000ms/128-token stress limits are not live defaults. The new configuration validator requires explicit positive values and signed current model/price/tokenizer evidence references.

Approve a conservative input upper-bound method for the exact payload and its full cost dimensions, real prices and financial ceiling. The adapter cannot prove tokenizer/provider overhead from bytes alone. The gate verifies required approved references and mathematical reservation sufficiency. Actual usage may still reveal incompatibility and consumes the only attempt.

Authorize an exact payload/configuration/adapter digest, absolute expiry, maximum one request and stop rules under an accountable execution/spend key. A separate reviewed source change is necessary to activate live transport; this candidate offers no switch. O01–O16 remain OPEN. No authority is supplied by completing this artifact.''')
config={'version':'DETACHED_V1','mode':'LIVE_CANARY','endpoint':'https://api.openai.com/v1/responses','method':'POST','model':None,'expectedModel':None,'maxInputTokens':None,'maxOutputTokens':None,'maxRequestBytes':None,'maxBodyBytes':None,'timeoutMs':None,'financialCeilingUsd':None,'inputUsdPerMillion':None,'outputUsdPerMillion':None,'maxRequests':1,'sourceAcceptanceRef':None,'securityAcceptanceRef':None,'modelEvidenceRef':None,'priceEvidenceRef':None,'tokenizerEvidenceRef':None,'payloadSha256':None,'runtimeSha256':b['runnerSourceSha256'],'adapterSha256':binding}
save('FINAL_CANARY_CONFIGURATION_TEMPLATE.json',{'configuration':config,'authorization':{'version':'DETACHED_AUTH_V1','domain':'ACCOUNTABLE_LIVE_AUTHORITY','authorizationId':None,'configurationSha256':None,'payloadSha256':None,'issuedAt':None,'expiresAt':None,'maxRequests':1,'signature':None},'status':'UNAPPROVED_NOT_EXECUTABLE','liveEntry':'UNCONDITIONALLY_DISABLED_IN_THIS_SOURCE','PILOT_READY':False,'canary_authorized':False,'confirmatory_authorized':False})
md('REMAINING_BLOCKERS.md','''# Remaining blockers and limits

No failing focused control or unresolved material defect is known in the tested offline adapter scope. The real HTTPS implementation has source evidence only. A true TLS connection, request/response behavior and provider billing have not been exercised. Live execution remains structurally disabled and cannot be enabled by a JSON manifest or approval flag.

Accountable source/security acceptance, an externally provisioned authentic trust root and owner decisions remain pending. Actual model/access/current prices, suitable timeout/output budget, exact approved payload, input-bound evidence, financial ceiling and expiry are unresolved. The final template deliberately refuses execution with null values. Historical gpt-5.6-sol and fixture gpt-offline-contract do not establish current model access.

Atomic mkdir and fsync provide a local one-attempt restriction for a trusted process and filesystem. Physical power-loss durability, hostile administrators deleting latch directories, same-process malicious capabilities and production authentication/database durability are not established. Disk/evidence-write failure stops execution; do not delete or retry the claimed authorization. Remote receipt/execution/billing cannot be inferred from local latch state. A cooperative JavaScript timeout cannot preempt synchronous work. Redirect/compression policies are intentionally fail closed.

The original missing paid HTTP ledger remains missing. CIOS/latest ISWA architecture and247/292 record, RQ1 historical replay, Skin Type V3.1 review requirements and the threshold provenance issue remain separate. No visual source or research endpoint was changed and no independent RQ2/RQ3 case was run.''')
md('NEXT_ACTION.md','''# Single next action

The accountable source and security owners should review the exact detached adapter digest and its signed-authority, disabled-live-entry, attempt-store and evidence semantics. Record acceptance or requested changes and identify the authentic execution authority key. Model, pricing, resource and one-request authorization decisions must then be complete before any separately reviewed live activation.''')
md('README.md','''# Reproduce the detached adapter tests

Native macOS and existing Bun1.3.14/TypeScript5.9.2 dependencies were used. No packages were installed. The four frozen validator snapshot files retain their original byte hashes. The full frozen controller is referenced by digest and remains in the repository. No controller arm, catalog, stage port, database or model is executed by this adapter.

Provide an existing local dependency directory via adapter/node_modules, then run from the package root with fresh log labels:

    python3 run_offline.py fresh-type type
    python3 run_offline.py fresh-tests suite

Each command runs a Seatbelt socket/private-file denial probe first, then Bun with no dotenv loading, no install, no config and a clean inherited environment. Bun's denied ancestor-path reads remain visible in stderr. Test states are new local adapter/artifacts directories and are excluded from the ZIP. They are engineering fixtures only.

The final source is adapter/src. adapter/SOURCE_BINDING.json covers all adapter and frozen-validator code. Source/code hashes and all actual command/exit records are included. Tests verify signatures using ephemeral synthetic keys, never real human approvals. Private keys, synthetic credential markers and opaque markers are not exported. Failure source snapshots under RAW_OFFLINE_TEST_LOGS are retained historical code from this implementation and are not the current entry.

The in-memory credential callback in the private HTTPS implementation is never called by this task. No real transport CLI or launcher exists. The returned event records distinguish origin NONE, INJECTED_FAKE_HTTP, REAL_PROVIDER_HTTP and LOCAL_VALIDATION_REPLAY. The current validator's diagnostic origin labels are preserved rather than overwritten.

No raw provider body or opaque content hash is retained. Capture integrity binds approved payload, safe projection hash, byte count, request identity and frozen runtime. Malformed/inconsistent usage is retained as a held response with null accepted usage, while the safe frozen reason indicates the failure. Actual invoice remains null. A later billing reconciliation must use separately authenticated records.

Red-to-green history is recorded in ADAPTER_TEST_RESULTS.json. An initial runtime-private-method regression failed35/36, then passed after using #requestOnce. A bytewise UTF8/BOM regression failed36/37 until explicit normalization and captured-byte binding were corrected. All37 final controls and final typecheck pass. Repeated runs are not independent research observations.''')
# Persist final source diff for reviewed implementation corrections.
with (A/'IMPLEMENTATION_CORRECTIONS.patch').open('w') as f:
 for log in ['run003-entry-regression','run009-utf8-diagnostic']:
  for old in sorted((A/'RAW_OFFLINE_TEST_LOGS'/log/'source_snapshot').glob('*.ts')):
   new=C/'src'/old.name
   if old.read_bytes()!=new.read_bytes():f.writelines(difflib.unified_diff(old.read_text().splitlines(True),new.read_text().splitlines(True),fromfile=log+'/'+old.name,tofile='adapter/src/'+old.name))
versions={'bun':subprocess.check_output(['bun','--version'],text=True).strip(),'typescript':load(C/'node_modules/typescript/package.json')['version'],'bunTypes':load(C/'node_modules/bun-types/package.json')['version']}
save('EVIDENCE_SCHEMA_AND_SEMANTIC_VERIFIER/IMPLEMENTATION_PROVENANCE.json',{'adapterSha256':binding,'schemaFile':'CANARY_EVENT_V2.schema.json','verifierFile':'adapter/src/evidence.ts','verifierSha256':sha(C/'src/evidence.ts'),'schemaChanges':['NONE origin and null expectedModel before gate','separate local replay and transport origins','billing null until independent reconciliation','authorization signature and payload verification separate from shape validation'],'dependencies':versions,'genuineHumanApprovalsGenerated':0,'applicationRuntimeModified':False})
# Export all new reports/source/logs, excluding installed dependencies and disposable state.
files=[]
for p in A.rglob('*'):
 if p.is_symlink() or not p.is_file():continue
 rel=p.relative_to(A)
 if {'node_modules','artifacts','__pycache__'} & set(rel.parts):continue
 if rel.parts[:2]==('adapter','logs'):continue
 if p.name in ['FILE_MANIFEST_SHA256.json','custodian-probe.txt']:continue
 files.append(p)
for p in files:
 assert p.suffix not in ['.pt','.pth','.jpg','.png','.sqlite','.db'] and not p.name.startswith('.env')
 t=p.read_text();assert str(Path.home()) not in t,('identifying local path',str(p))
save('FILE_MANIFEST_SHA256.json',{'algorithm':'SHA-256','selfExcluded':True,'entries':[{'path':str(p.relative_to(A)),'sha256':sha(p),'bytes':p.stat().st_size} for p in sorted(files)]})
zp=A.parent/'SKINAGENT_DETACHED_TRANSPORT_ADAPTER_20261128_001.zip'
with zipfile.ZipFile(zp,'x',zipfile.ZIP_DEFLATED) as z:
 for p in files+[A/'FILE_MANIFEST_SHA256.json']:z.write(p,str(p.relative_to(A)))
with zipfile.ZipFile(zp) as z:
 assert z.testzip() is None
 for e in load(A/'FILE_MANIFEST_SHA256.json')['entries']:assert hashlib.sha256(z.read(e['path'])).hexdigest()==e['sha256']
print(json.dumps({'zip':str(zp),'sha256':sha(zp),'members':len(files)+1,'adapterSha256':binding,'frozenRuntimeDigest':b['runnerSourceSha256'],'testsPassed':37,'typecheck':'PASS'},indent=2))
