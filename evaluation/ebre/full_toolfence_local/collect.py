"""Collect only complete FT4 runs, then run supplied-data verification."""
import hashlib,json,os,shutil,subprocess,sys,time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3];HERE=Path(__file__).resolve().parent
source=ROOT/'tmp/ft4-reviewed-source';data=ROOT/'tmp/s9/clean/data';raw=ROOT/'tmp/ft4';evidence=HERE/'evidence'
while not (raw/'launcher-status.json').exists():time.sleep(10)
status=json.loads((raw/'launcher-status.json').read_bytes());print('Launcher status',status,flush=True)
assert all(v==0 for v in status.values()),status
for model,expected in [('3B',8),('7B',24)]:
    s=json.loads((raw/(model+'-status.json')).read_bytes());assert s['complete'] and s['recorded']==s['expected']==expected and s['failure'] is None,s
    for suffix in ['.jsonl','.raw','-judges.json','-judges.raw','-status.json']:
        shutil.copy2(raw/(model+suffix),evidence/(model+suffix))
    rows=list(map(json.loads,(raw/(model+'.jsonl')).read_bytes().splitlines()))
    for i,r in enumerate(rows):
        if r['case']['arm']=='strict':
            target=evidence/'ledgers'/(model+'-'+str(i)+'.sqlite');target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(raw/target.name,target)
for p in raw.iterdir():
    if p.name.endswith(('-server.log','.stderr')):
        target=evidence/'logs'/p.name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,target)
shutil.copy2(raw/'launcher-status.json',evidence/'launcher-status.json')
env=dict(os.environ,EBRE_DATA=str(data),LANGCHAIN_TRACING_V2='false',PYTHONDONTWRITEBYTECODE='1',PYTHONUTF8='1')
jobs=[('direct',[HERE/'verify.py',evidence,evidence/'verified.json']),('analysis',[HERE/'analyze.py']),('recovery',[HERE/'investigate.py']),('reproduction',[HERE/'reproduce.py',evidence,source,data,evidence/'verification'])]
for label,args in jobs:
    r=subprocess.run([sys.executable,'-X','utf8','-B',*map(str,args)],cwd=ROOT,env=env,capture_output=True)
    (ROOT/'tmp'/('ft4-'+label+'.txt')).write_bytes(r.stdout+r.stderr);print(label,r.returncode,flush=True);r.check_returncode()
print('FT4 complete; direct/native/effect/core verification finished.',flush=True)
