"""Read-only byte/record audit. Never imports SkinAgent or opens a service."""
import csv, hashlib, json, subprocess, zipfile
from collections import Counter, defaultdict
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo

R=Path(__file__).resolve().parents[3]
A=Path(__file__).resolve().parents[1]
def sha(p): return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def canon(x): return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode()
def digest(x): return hashlib.sha256(canon(x)).hexdigest()
def load(p): return json.loads(Path(p).read_text())
def save(name,x): (A/'CHECKS'/name).write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n')

checks=[]
def check(name,ok,detail): checks.append(dict(name=name,passed=bool(ok),detail=detail))
core=R/'research_recovery/r1_r2_source_closure_20261018_001'
m=load(core/'SOURCE_HASH_MANIFEST.json')
entries=[dict(path=n,sha256=sha(core/'IMPLEMENTED_MINIMUM_FAITHFUL_CORE_SOURCE'/n)) for n in m['files']]
check('Core file hashes',all(e['sha256']==m['files'][e['path']]['newSha256'] for e in entries),len(entries))
check('Core canonical aggregate',digest(entries)==m['runtimeSourceHash'],digest(entries))
bindings=[]
for folder,manifest,key in [
 ('paired_core_runner_integration_offline_20261020_001','RUNNER_SOURCE_BINDING.json','runnerSourceSha256'),
 ('synthetic_core_pilot_candidate_20261020_001','RUNNER_SOURCE_BINDING.json','runnerSourceSha256'),
 ('v5_3_final_response_boundary_20261023_001','V53_SOURCE_BINDING.json','sourceSha256')]:
 root=R/'research_recovery'/folder; b=load(root/manifest)
 actual=[dict(path=e['path'],sha256=sha(root/e['path'])) for e in b['entries']]
 ok=actual==b['entries']; agg=digest(actual)
 check(folder+' file pins',ok,len(actual));check(folder+' aggregate',agg==b[key],agg)
 bindings.append(dict(folder=folder,manifest=manifest,expected=b[key],observed=agg,files=len(actual),matches=ok and agg==b[key]))
save('SOURCE_PIN_RECHECK.json',dict(coreDigest=digest(entries),bindings=bindings))

P=R/'research_recovery/paper_b_run004_reproducibility_20261025_001/kit_execution/paperb_native_run_lkeLMOjL/results/run004'
def rows(n): return [json.loads(l) for l in (P/n).read_text().splitlines() if l.strip()]
w=rows('WIRE_RESULTS.jsonl'); by=defaultdict(Counter);oracle={}
for r in w:
 by[r['implementation']][r['classification']]+=1
 key=r['id']; val=(r['oracle'],r['payloadSha256'])
 if key in oracle: check('paired wire oracle/payload '+key,oracle[key]==val,key)
 oracle[key]=val
check('178 wire controls, 356 component decisions',len(oracle)==178 and len(w)==356,dict(fixtures=len(oracle),decisions=len(w)))
integ=rows('INTEGRATION_RESULTS.jsonl'); prov=rows('PROVENANCE_RESULTS.jsonl'); mut=rows('MUTATION_RESULTS.jsonl')
summary=load(P/'SUMMARY.json')
save('RUN004_RECOUNT.json',dict(kind='READ_ONLY_RECOUNT_NOT_REEXECUTION',wire={k:dict(v) for k,v in by.items()},uniqueFixtures=len(oracle),integrationRows=len(integ),provenanceRows=len(prov),mutationRows=len(mut),integrationFields=sorted(integ[0]),provenanceFields=sorted(prov[0]),mutationFields=sorted(mut[0]),preservedSummary=summary))
check('40 integration records',len(integ)==40,len(integ));check('7 provenance records',len(prov)==7,len(prov));check('7 mutation operators',len(mut)==7,len(mut))

external=[]
for n in ['SkinAgent_RQ1_V31_20261125T211514Z_792a8ddc.zip','SkinAgent_RQ1_V3_20261125T195546Z_7a8378b2.zip','SkinAgent_ISWA_CAS_DC_Overleaf_Project_FIXED_20261121_v2.zip']:
 p=Path.home()/'Downloads'/n
 with zipfile.ZipFile(p) as z:
  bad=z.testzip();check(n+' ZIP CRC',bad is None,bad)
  row=dict(archive=n,sha256=sha(p),members=len(z.namelist()),crcOk=bad is None)
  if n.startswith('SkinAgent_RQ1'):
   s=json.loads(z.read('00_summary.json'))
   # Only aggregate reports; no image rows, identities, thumbnails or private paths.
   row['summary']={k:s[k] for k in ['version','status','stage','readiness','policy','review','technical','manifest','metadata','materialization'] if k in s}
   for name in ['99_report_sha256.json','03_source_snapshot_check.json']:
    row[name]=json.loads(z.read(name))
  else:
   row['membersSha256']={f:hashlib.sha256(z.read(f)).hexdigest() for f in z.namelist() if f.endswith(('.tex','.bib','.md','.json'))}
   anchors=[]
   for f in ['main.tex','current_body.tex']:
    for i,l in enumerate(z.read(f).decode().splitlines(),1):
     if any(t in l.lower() for t in ['cios','count-informed','ciosh','unrun','o01','checkpoint','bridge','526','84.59','c*/d','c* and d','independent','current local']):
      anchors.append(dict(member=f,line=i,text=l))
   row['manuscriptAnchors']=anchors
  external.append(row)
save('EXTERNAL_NEWER_ARTIFACTS.json',external)

# All tracked source and chosen historical source/manifests are only read.
selected=set()
for base in ['apps/backend/src','apps/visual-service','scripts','evaluation/agentic']:
 for p in (R/base).rglob('*'):
  if p.is_file() and not p.is_symlink() and p.suffix in ('.ts','.py','.json','.md') and '__pycache__' not in p.parts: selected.add(p)
for folder in ['r1_r2_source_closure_20261018_001','paired_core_runner_integration_offline_20261020_001','synthetic_core_pilot_candidate_20261020_001','v5_3_final_response_boundary_20261023_001','study_interface_implementation_offline_20261018_001','methodology_major_revision_20261015_001','study_interface_post_input_reconciliation_20261018_001','statistical_inference_validation_20261016_001']:
 root=R/'research_recovery'/folder
 for base in ['src','runtime/src','synthetic_core_candidate/src','synthetic_core_candidate/runtime/src','IMPLEMENTED_MINIMUM_FAITHFUL_CORE_SOURCE/src','MINIMAL_INTERFACE_IMPLEMENTATION']:
  for p in (root/base).rglob('*'):
   if p.is_file() and not p.is_symlink() and p.suffix in ('.ts','.py','.json','.mjs') and not {'node_modules','__pycache__'} & set(p.parts): selected.add(p)
 for p in root.iterdir():
  if p.is_file() and p.suffix in ('.md','.json'): selected.add(p)
for base in [R/'research_recovery/10_REPORT',R/'studies/skinagent_recovery_20260930/recovery',P]:
 for p in base.iterdir():
  if p.is_file() and p.suffix in ('.md','.json','.jsonl'): selected.add(p)
for n in ['paper_b_submission_finalization_20261025_001/AUTHOR_LED_TEST_RESULTS.json','paper_b_run004_reproducibility_20261025_001/POST_RUN_AUDIT.json','native_v5_3_offline_remediation_20261013_001/FINAL_STATUS.json','phase4b_human_evaluation_infrastructure_20261014_001/READINESS_FLAGS.json']:
 selected.add(R/'research_recovery'/n)
tracked=set(subprocess.check_output(['git','ls-files'],cwd=R,text=True).splitlines())
records=[dict(path=str(p.relative_to(R)),sha256=sha(p),gitTracked=str(p.relative_to(R)) in tracked) for p in sorted(selected)]
save('PRESERVATION_BEFORE.json',records)
save('AUDIT_CHECKS.json',dict(date=datetime.now(ZoneInfo('Asia/Dhaka')).isoformat(),method='STDLIB_READ_ONLY_NO_APPLICATION_IMPORTS',checks=checks,passed=sum(c['passed'] for c in checks),total=len(checks),behavioralSuitesRerun=0,providerRequests=0,databaseOperations=0))
print(json.dumps(dict(checks=len(checks),passed=sum(c['passed'] for c in checks),failures=[c for c in checks if not c['passed']],filesSnapshotted=len(records),run004Fields={'integration':sorted(integ[0]),'mutation':sorted(mut[0])}),indent=2))
