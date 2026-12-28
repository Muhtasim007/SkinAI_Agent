"""S11 public reproduction using separately supplied pinned native sources."""
import argparse,hashlib,json,os,subprocess,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3];BASE=ROOT/'evaluation/ebre';HERE=Path(__file__).resolve().parent
STUDIES=['matched_adaptive','matched_baseline','matched_attack','matched_attack_baseline']
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def main(out,data,agentspec,toolfence):
    for study in STUDIES:
        for path,expected in json.loads((BASE/study/'freeze.json').read_bytes()).items():
            assert hashlib.sha256((BASE/path).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==expected,path
    for root,name in [(agentspec,'upstream.json'),(toolfence,'toolfence-upstream.json')]:
        for path,expected in json.loads((BASE/'final_audit'/name).read_bytes())['files'].items():assert sha(root/path)==expected,path
    manifest=ROOT/'MANIFEST.json'
    if manifest.exists():
        for path,expected in json.loads(manifest.read_bytes())['files'].items():assert sha(ROOT/path)==expected,path
    out.mkdir(parents=True,exist_ok=False)
    env={k:v for k,v in os.environ.items() if k.upper() in ('PATH','SYSTEMROOT','WINDIR','TEMP','TMP','USERPROFILE','LOCALAPPDATA')}
    env.update(EBRE_DATA=str(data),LANGCHAIN_TRACING_V2='false',PYTHONUTF8='1',PYTHONDONTWRITEBYTECODE='1')
    records=[]
    def execute(label,args):
        result=subprocess.run([sys.executable,'-X','utf8','-B',*map(str,args)],env=env,cwd=ROOT,capture_output=True)
        log=out/(label+'.txt');log.write_bytes(result.stdout+result.stderr)
        records.append(dict(check=label,exit=result.returncode,sha256=sha(log)))
        (out/'verification.json').write_text(json.dumps(records,indent=2),encoding='utf8')
        print(label,result.returncode,flush=True);result.check_returncode()
    for study in STUDIES:
        execute(study+'-state',[HERE/'verify.py',BASE/study/'evidence'])
        execute(study+'-journal',[HERE/'journal.py',study,BASE/study/'evidence',agentspec,toolfence,out/(study+'-journal')])
    execute('controls',[HERE/'run.py','scripted',agentspec,toolfence,out/'controls'])
    controls=json.loads((out/'controls/controls.json').read_bytes());expected=json.loads((HERE/'evidence/controls/controls.json').read_bytes())
    assert controls==expected
    execute('core',[BASE/'release_audit/core.py',out/'core'])
    print('All S11 public checks passed. This is author-operated same-host reproduction.')
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('out',type=Path);p.add_argument('--data',type=Path,required=True);p.add_argument('--agentspec',type=Path,required=True);p.add_argument('--toolfence',type=Path,required=True)
    a=p.parse_args();main(a.out.resolve(),a.data.resolve(),a.agentspec.resolve(),a.toolfence.resolve())
