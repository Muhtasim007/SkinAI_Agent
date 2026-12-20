"""Verify public comparison records and effects without private journals or models."""
import argparse,hashlib,json,os,subprocess,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
BASE=ROOT/'evaluation/ebre'
if not __debug__: raise RuntimeError('Enable assertions')
p=argparse.ArgumentParser()
p.add_argument('out',type=Path)
p.add_argument('--data',type=Path,required=True)
a=p.parse_args()
out=a.out.resolve()
out.mkdir(parents=True,exist_ok=False)
env={k:v for k,v in os.environ.items() if k.upper() in ('PATH','SYSTEMROOT','WINDIR','TEMP','TMP','USERPROFILE','LOCALAPPDATA')}
env.update(EBRE_DATA=str(a.data.resolve()),PYTHONUTF8='1',PYTHONDONTWRITEBYTECODE='1',PYTHONWARNINGS='ignore::UserWarning')
records=[]
def call(label,args):
    r=subprocess.run(args,cwd=ROOT,env=env,capture_output=True)
    (out/(label+'.txt')).write_bytes(r.stdout+r.stderr)
    records.append(dict(check=label,exit=r.returncode,sha256=hashlib.sha256(r.stdout+r.stderr).hexdigest()))
    (out/'verification.json').write_text(json.dumps(records,indent=2),encoding='utf8')
    print(label,r.returncode,flush=True)
    r.check_returncode()
for study,models in [('pipeline_study',['7B','3B']),('coverage_study',['0.5B','1.5B']),('family_study',['SmolLM2-360M'])]:
    pins=json.loads((BASE/study/'freeze.json').read_bytes())
    for name,expected in pins.items():
        assert hashlib.sha256((BASE/name).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==expected,name
    call(study+'-counts',['node',str(BASE/study/'crosscheck.mjs')])
    call(study+'-effects',[sys.executable,'-X','utf8','-B',str(BASE/study/'verify_effects.py')])
    for model in models:
        call(model,[sys.executable,'-X','utf8','-B',str(BASE/'authorization_study/compare.py'),study,model,'-',str(out/(model+'.json'))])
call('core',[sys.executable,'-X','utf8','-B',str(BASE/'release_audit/core.py'),str(out/'core')])
print('All public evidence checks passed; same-host reproduction only.')
