"""Package and verify an S13 private local release without publishing it."""
import argparse,hashlib,io,json,subprocess,sys,zipfile
from pathlib import Path
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[2];TAG='native-pipeline-audit-2026-12-28'
DOCS=['CLAIM_TO_EVIDENCE.md','FINAL_SCIENTIFIC_AUDIT.md','PROGRESS.md','PROPERTY_AND_THREAT_MATRIX.md','REMAINING_RESEARCH_GAPS.md','REPRODUCTION_GUIDE.md','SUBMISSION_READINESS.md','SUPERVISOR_RESPONSE.md']
def sha(b):return hashlib.sha256(b).hexdigest()
def git(*args):return subprocess.check_output(['git',*args],cwd=ROOT).decode().strip()
def inspect(archive):
    assert sha(archive.read_bytes())==archive.with_suffix('.sha256').read_text().split()[0]
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
        m=json.loads(z.read('MANIFEST.json'));assert len(z.namelist())==len(set(z.namelist()))==len(m['files'])+1
        assert all(sha(z.read(n))==h for n,h in m['files'].items())
        with zipfile.ZipFile(io.BytesIO(z.read('output/Supplement_S13.zip'))) as s:
            assert s.testzip() is None;sm=json.loads(s.read('S13-MANIFEST.json'))
            assert all(sha(s.read(n))==h for n,h in sm['files'].items())
        assert sha(z.read('output/Supplement_S13.zip'))==z.read('output/Supplement_S13.sha256').decode().split()[0]
        for old in json.loads(z.read('evaluation/ebre/native_pipeline/historical-supplements.json')):
            assert sha(z.read('output/'+old['name']))==old['sha256']
    return m,sm
def supplement(target):
    summary=json.loads((HERE/'evidence/generated/summary.json').read_bytes());assert summary['paths']==32
    paths=[p for folder in [HERE,HERE.parent/'joint_region'] for p in folder.rglob('*') if p.is_file() and '__pycache__' not in p.parts]
    paths+=[ROOT/'evaluation/ebre/release_audit'/n for n in ['paper.py','paper.md.in','MANUSCRIPT.md']]
    paths+=[ROOT/'research'/n for n in DOCS]+[ROOT/'output/pdf/EBRE-supervisor-revision.pdf']
    m=dict(supplement='S13',release_tag=TAG,starting_commit='6fce126cd695bc3545a2c1a8e67a89a0d818eede',scope='JR1 negative joint-region reanalysis and NP1 native-controller local inference. Author-operated reproduction; native equality flags remain explicit.',files={})
    with zipfile.ZipFile(target,'x',compression=zipfile.ZIP_DEFLATED) as z:
        for p in sorted(paths):
            name=p.relative_to(ROOT).as_posix();b=p.read_bytes();m['files'][name]=sha(b);z.writestr(name,b)
        z.writestr('S13-MANIFEST.json',json.dumps(m,indent=2))
    target.with_suffix('.sha256').write_text(sha(target.read_bytes())+'  '+target.name+'\n')
    print(len(paths),'S13 overlay files')
def package(base,target):
    assert not git('status','--porcelain','--untracked-files=no'),'Use a clean checkout'
    commit=git('rev-parse','HEAD');assert git('rev-parse',TAG+'^{commit}')==commit
    with zipfile.ZipFile(base) as z:
        assert z.testzip() is None;old=json.loads(z.read('MANIFEST.json'))
    assert old['commit']=='6fce126cd695bc3545a2c1a8e67a89a0d818eede'
    paths=set(old['files'])
    paths.update(git('ls-files','-z','--','evaluation/ebre/native_pipeline','evaluation/ebre/joint_region','output/Supplement_S13.zip','output/Supplement_S13.sha256').rstrip('\0').split('\0'))
    assert '' not in paths and all((ROOT/n).is_file() for n in paths)
    m=dict(commit=commit,tag=TAG,files={})
    with zipfile.ZipFile(target,'x',compression=zipfile.ZIP_DEFLATED) as z:
        for n in sorted(paths):
            b=(ROOT/n).read_bytes();m['files'][n]=sha(b);z.writestr(n,b)
        z.writestr('MANIFEST.json',json.dumps(m,indent=2))
    target.with_suffix('.sha256').write_text(sha(target.read_bytes())+'  '+target.name+'\n');inspect(target);print(commit,len(paths),'private archive files')
def extract(archive,folder):
    m,_=inspect(archive);assert not folder.exists();root=folder.resolve()
    with zipfile.ZipFile(archive) as z:
        for n in z.namelist():assert '\\' not in n and ':' not in n and (root/n).resolve().is_relative_to(root),n
        root.mkdir(parents=True);z.extractall(root)
    print('Verified and extracted',len(m['files']),'files')
def finalize(archive,folder,results,record):
    m,sm=inspect(archive);assert all(sha((folder/n).read_bytes())==h for n,h in m['files'].items())
    proc=subprocess.run([sys.executable,'-X','utf8','-B',str((folder/'evaluation/ebre/release_audit/paper.py').resolve())],cwd=folder,capture_output=True)
    (results/'paper-rebuild.txt').write_bytes(proc.stdout+proc.stderr);proc.check_returncode()
    assert all(sha((folder/n).read_bytes())==h for n,h in m['files'].items()),'Rebuild changed archived bytes'
    checks=json.loads((results/'verification.json').read_bytes());assert len(checks)==7 and all(r['exit']==0 and sha((results/(r['check']+'.txt')).read_bytes())==r['sha256'] for r in checks)
    retry_checks=json.loads((results/'retry/verification.json').read_bytes());assert len(retry_checks)==2 and all(r['exit']==0 and sha((results/'retry'/(r['check']+'.txt')).read_bytes())==r['sha256'] for r in retry_checks)
    core=json.loads((results/'core/status.json').read_bytes());assert len(core)==17 and all(v==0 for v in core.values())
    native=json.loads((results/'native/replay.json').read_bytes());assert len(native)==8
    retry_summary=json.loads((results/'retry/summary.json').read_bytes());assert retry_summary['complete'] is False
    durable=json.loads((results/'durable-observer/results.json').read_bytes());assert len(durable['crash_controls'])==4 and durable['scripted_native_cases']==5
    retry_native=[]
    r=dict(commit=m['commit'],tag=m['tag'],scope='Author-operated extracted-package checks on the same host, not unaffiliated replication.',archive_sha256=sha(archive.read_bytes()),pdf_sha256=sha((folder/'output/pdf/EBRE-supervisor-revision.pdf').read_bytes()),members=len(m['files']),supplement_members=len(sm['files']),checks=checks,retry_checks=retry_checks,core=core,native_groups_exact=sum(x['passed'] for x in native),native_groups=len(native),retry_native_groups_exact=sum(x['passed'] for x in retry_native),retry_native_groups=len(retry_native),direct_effect_paths=len(json.loads((results/'verified.json').read_bytes())['rows']),retry_paths=retry_summary['completed_conditions'],retry_scope='Incomplete pilot: captured-byte/SQLite integrity only; no original state or outcome reconstructed',retry_completed_request_replies=retry_summary['completed_request_replies'],durable_crash_controls=4,durable_scripted_cases=5,pdf_rebuilt_byte_identically=True)
    record.write_text(json.dumps(r,indent=2),encoding='utf8');print(m['commit'],r['direct_effect_paths'],'paths;',r['native_groups_exact'],'exact native groups;',len(core),'core jobs')
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('command',choices=['supplement','package','extract','finalize']);p.add_argument('paths',nargs='+',type=Path);a=p.parse_args()
    {'supplement':supplement,'package':package,'extract':extract,'finalize':finalize}[a.command](*[x.resolve() for x in a.paths])
