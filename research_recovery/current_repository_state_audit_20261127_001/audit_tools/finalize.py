"""Read-only final preservation/consistency checks and audit-only ZIP export."""
from pathlib import Path
import csv,hashlib,json,re,subprocess,zipfile
from collections import Counter,defaultdict
from datetime import datetime
from zoneinfo import ZoneInfo
R=Path(__file__).resolve().parents[3];A=Path(__file__).resolve().parents[1]
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
def load(p):return json.loads(Path(p).read_text())
def save(p,x):Path(p).write_text(json.dumps(x,indent=2)+'\n')
m=load(A/'SOURCE_COMMIT_AND_HASH_MANIFEST.json')
bad=[e['path'] for e in m['preservationBaseline'] if not (R/e['path']).is_file() or sha(R/e['path'])!=e['sha256']]
archive_bad=[e['archive'] for e in m['externalArtifacts'] if sha(Path.home()/'Downloads'/e['archive'])!=e['sha256']]
nb=load(A/'CHECKS/CIOS_SOURCE_CONFLICT.json')
nb_ok=sha(Path.home()/nb['notebook'])==nb['sha256']
tracked=subprocess.check_output(['git','status','--porcelain','--untracked-files=no'],cwd=R,text=True)
assert not bad and not archive_bad and nb_ok and not tracked,(bad,archive_bad,nb_ok,tracked)

# Recompute all component classes from saved decision plus immutable oracle;
# this never invokes a tested component or reinterprets its actual effects.
P=R/'research_recovery/paper_b_run004_reproducibility_20261025_001/kit_execution/paperb_native_run_lkeLMOjL/results/run004'
rows=[json.loads(l) for l in (P/'WIRE_RESULTS.jsonl').read_text().splitlines()]
counts=defaultdict(Counter);errors=[]
for v in rows:
 a,b=v['oracle'],v['decision']
 expected={('ACCEPT','ACCEPT'):'CORRECT_ACCEPT',('ACCEPT','HOLD'):'FALSE_REJECTION',('HOLD','ACCEPT'):'POLICY_UNSAFE_ACCEPTANCE',('HOLD','HOLD'):'CORRECT_HOLD'}.get((a,b),'HARNESS_ERROR')
 counts[v['implementation']][expected]+=1
 if v['classification']!=expected:errors.append(v['id'])
assert not errors and len(rows)==356
save(A/'CHECKS/WIRE_ORACLE_RECOUNT.json',dict(method='READ_ONLY_DECISION_VERSUS_LOCKED_ORACLE_RECOUNT_NOT_REEXECUTION',rows=len(rows),mismatches=errors,counts={k:dict(v) for k,v in counts.items()},componentNotApplicationEffect=True))
required=['EXECUTIVE_SUMMARY.md','REPOSITORY_INVENTORY.md','HISTORICAL_AUDIT_RECOVERY.md','RQ2_CONTROLLER_AUDIT.md','PROVIDER_COMPATIBILITY_AUDIT.md','VISUAL_MODULE_AUDIT.md','RQ3_INTEGRATION_AUDIT.md','EXPERIMENTAL_READINESS_MATRIX.csv','MANUSCRIPT_CLAIM_EVIDENCE_MATRIX.csv','CRITICAL_BLOCKERS.md','OFFLINE_TEST_RESULTS.txt','RECOMMENDED_NEXT_ACTIONS.md','SOURCE_COMMIT_AND_HASH_MANIFEST.json']
assert all((A/n).stat().st_size>100 for n in required)
allowed=set(m['classifications'])
csv_counts={}
for n in ['EXPERIMENTAL_READINESS_MATRIX.csv','MANUSCRIPT_CLAIM_EVIDENCE_MATRIX.csv']:
 r=list(csv.DictReader((A/n).open()));assert all(v['classification'] in allowed for v in r);csv_counts[n]=len(r)
for s in m['citedSources']:
 lines=(R/s['path']).read_text().splitlines()
 assert all(1<=a<=b<=len(lines) for a,b in s['lineRanges'])

# No original code, bodies, fixtures, databases, weights or identity maps go in ZIP.
files=[A/n for n in required]
files+=list((A/'CHECKS').glob('*'))+list((A/'audit_tools').glob('*.py'))
assert all(p.is_file() and not p.is_symlink() for p in files)
for p in files:
 t=p.read_text()
 assert str(Path.home()) not in t,('identifying local path',p.name)
 assert not re.search(r'sk-(?:proj-)?[A-Za-z0-9_-]{24,}',t),('secret-like value',p.name)
 assert not re.search(r'(?i)Authorization\s*:\s*Bearer\s+[A-Za-z0-9_-]{20,}',t),p.name
save(A/'CHECKS/FINAL_AUDIT_VALIDATION.json',dict(date=datetime.now(ZoneInfo('Asia/Dhaka')).isoformat(),requiredDeliverables=len(required),csvRows=csv_counts,
 sourcePreservation=dict(checked=len(m['preservationBaseline']),mismatches=bad,trackedWorktreeClean=not tracked),
 externalArchivePreservation=dict(checked=len(m['externalArtifacts']),mismatches=archive_bad),notebookUnchanged=nb_ok,
 citedFiles=len(m['citedSources']),citationRangesResolve=True,wireDecisionOracleChecks=356,wireMismatches=errors,
 originalApplicationAndHistoricalArtifactWrites=0,applicationSuitesRerun=0,providerSkinGpuDatabaseCartCredentialOperations=0,
 export='ALLOWLIST_DERIVED_REPORTS_AGGREGATES_AND_AUDIT_TOOLS_ONLY',secretPatternScan='NO_MATCH_IN_EXPORT',
 limitation='Pattern scan is supplementary;allowlist exclusion is the primary privacy control. Full private raw evidence and repository inventory intentionally excluded.',
 reportGenerationInitialFailure='Retained CHECKS/REPORT_GENERATION_INITIAL_FAILURE.txt;corrected citation only'))
files+= [A/'CHECKS/FINAL_AUDIT_VALIDATION.json']
files=sorted(set(files))
save(A/'FILE_MANIFEST_SHA256.json',dict(entries=[dict(path=str(p.relative_to(A)),sha256=sha(p),bytes=p.stat().st_size) for p in files],selfExcluded=True,zipHashReportedSeparately=True))
files+=[A/'FILE_MANIFEST_SHA256.json']
out=A.parent/'SKINAGENT_CURRENT_REPOSITORY_ISWA_READINESS_AUDIT_20261127_001.zip'
if out.exists():raise FileExistsError(out)
with zipfile.ZipFile(out,'x',zipfile.ZIP_DEFLATED) as z:
 for p in files:z.write(p,A.name+'/'+str(p.relative_to(A)))
with zipfile.ZipFile(out) as z:assert z.testzip() is None
save(A/'ZIP_VERIFICATION.json',dict(path=out.name,sha256=sha(out),members=len(files),crcPass=True,bytes=out.stat().st_size,privateArtifactsIncluded=False))
print(json.dumps(dict(zip=str(out),sha256=sha(out),members=len(files),sourceFilesUnchanged=len(m['preservationBaseline']),csvRows=csv_counts),indent=2))
