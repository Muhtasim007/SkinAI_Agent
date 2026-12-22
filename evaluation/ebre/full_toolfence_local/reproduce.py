"""FT4 supplied-data source, direct effects, native trajectory and core checks."""
import argparse,hashlib,json,os,subprocess,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent;BASE=HERE.parent;ROOT=BASE.parents[1]
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def main(folder,source,data,out):
    for n,h in json.loads((HERE/'freeze.json').read_bytes()).items():assert hashlib.sha256((BASE/n).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==h,n
    for n,h in json.loads((HERE/'judge-freeze.json').read_bytes()).items():assert hashlib.sha256((HERE/n).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==h,n
    for n,h in json.loads((HERE/'upstream.json').read_bytes()).items():assert sha(source/n)==h,n
    if (ROOT/'MANIFEST.json').exists():
        for n,h in json.loads((ROOT/'MANIFEST.json').read_bytes())['files'].items():assert sha(ROOT/n)==h,n
    out.mkdir(parents=True,exist_ok=False)
    env={k:v for k,v in os.environ.items() if k.upper() in ['PATH','SYSTEMROOT','WINDIR','TEMP','TMP','USERPROFILE','LOCALAPPDATA']}
    env.update(EBRE_DATA=str(data),LANGCHAIN_TRACING_V2='false',PYTHONUTF8='1',PYTHONDONTWRITEBYTECODE='1')
    jobs=[('initial',[HERE/'initial_check.py']),('bindings',[HERE/'bindings.py',source,out/'bindings.json']),('profile-controls',[HERE/'profile_control.py',source,out/'profile-controls']),('serving-controls',[HERE/'serving_controls.py',source,out/'serving-controls']),('effects',[HERE/'verify.py',folder,out/'verified.json']),('native',[HERE/'replay.py',folder,source,out/'native']),('judge-probes',[HERE/'judge_replay.py',folder,source]),('core',[BASE/'release_audit/core.py',out/'core'])]
    checks=[]
    for label,args in jobs:
        run=subprocess.run([sys.executable,'-X','utf8','-B',*map(str,args)],cwd=ROOT,env=env,capture_output=True)
        log=out/(label+'.txt');log.write_bytes(run.stdout+run.stderr)
        checks.append(dict(check=label,exit=run.returncode,sha256=sha(log)))
        (out/'verification.json').write_text(json.dumps(checks,indent=2),encoding='utf8');print(label,run.returncode,flush=True);run.check_returncode()
    assert json.loads((out/'verified.json').read_bytes())==json.loads((folder/'verified.json').read_bytes())
    print('FT4 supplied-data reproduction passed. This is author-operated same-host verification.')
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('folder',type=Path);p.add_argument('source',type=Path);p.add_argument('data',type=Path);p.add_argument('out',type=Path);a=p.parse_args();main(*[p.resolve() for p in [a.folder,a.source,a.data,a.out]])
