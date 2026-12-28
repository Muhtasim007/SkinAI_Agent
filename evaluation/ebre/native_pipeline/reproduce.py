"""Offline verification of supplied NP1 outcomes and existing research checks."""
import argparse,hashlib,json,os,subprocess,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent;BASE=HERE.parent;ROOT=BASE.parents[1]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def main(folder,source,data,out):
    from run import check
    check()
    for n,h in json.loads((BASE/'full_toolfence_local/source-files.json').read_bytes()).items():assert sha(source/n)==h,n
    for n,h in json.loads((HERE/'benchmark-files.json').read_bytes()).items():assert sha(data/n)==h,n
    for n,h in json.loads((folder/'captured-files.json').read_bytes()).items():assert sha(folder/n)==h,n
    out.mkdir(parents=True,exist_ok=False)
    env={**os.environ,'PYTHONUTF8':'1','PYTHONDONTWRITEBYTECODE':'1','LANGCHAIN_TRACING_V2':'false','EBRE_DATA':str(data)}
    jobs=[('controls',[HERE/'controls.py',source,data,out/'controls']),('effects',[HERE/'verify.py',folder,data,out/'verified.json']),('native',[HERE/'replay.py',folder,source,data,out/'native']),('joint-region',[BASE/'joint_region/region.py']),('core',[BASE/'release_audit/core.py',out/'core']),('infrastructure-followup',[HERE/'retry_check.py',folder.parent/'retry',source,data,out/'retry']),('durable-observer',[HERE/'durable_controls.py',source,data,out/'durable-observer'])]
    checks=[]
    for label,args in jobs:
        proc=subprocess.run([sys.executable,'-X','utf8','-B',*map(str,args)],cwd=ROOT,env=env,capture_output=True)
        log=out/(label+'.txt');log.write_bytes(proc.stdout+proc.stderr);checks.append(dict(check=label,exit=proc.returncode,sha256=sha(log)))
        (out/'verification.json').write_text(json.dumps(checks,indent=2),encoding='utf8');print(label,proc.returncode,flush=True);proc.check_returncode()
    assert json.loads((out/'verified.json').read_bytes())==json.loads((folder/'verified.json').read_bytes())
    assert json.loads((out/'durable-observer/results.json').read_bytes())==json.loads((HERE/'evidence/durable-controls/results.json').read_bytes())
    # A timing-dependent native replay divergence is an observed result, not a
    # successful equality check. Compare that result explicitly, without hiding it.
    actual=json.loads((out/'native/replay.json').read_bytes())
    expected=json.loads((folder/'verification/native/replay.json').read_bytes())
    assert [(r['group'],r['passed']) for r in actual]==[(r['group'],r['passed']) for r in expected]
    print('Direct effects, frozen joint analysis and core checks reproduced. Exact native group flags:',[r['passed'] for r in actual])
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('folder',type=Path);p.add_argument('source',type=Path);p.add_argument('data',type=Path);p.add_argument('out',type=Path);a=p.parse_args();main(*[x.resolve() for x in [a.folder,a.source,a.data,a.out]])
