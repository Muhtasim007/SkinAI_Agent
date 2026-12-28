"""Collect and independently reconstruct this release's completed local run."""
import argparse,hashlib,json,os,subprocess,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent;BASE=HERE.parent;ROOT=BASE.parents[1]
def main(scratch,source,data):
    from run import check
    from collect import main as collect
    check();folder=HERE/'evidence/generated';collect(scratch,folder)
    for n,h in json.loads((BASE/'full_toolfence_local/source-files.json').read_bytes()).items():assert hashlib.sha256((source/n).read_bytes()).hexdigest()==h,n
    for n,h in json.loads((HERE/'benchmark-files.json').read_bytes()).items():assert hashlib.sha256((data/n).read_bytes()).hexdigest()==h,n
    out=folder/'verification';out.mkdir();checks=[]
    env={**os.environ,'PYTHONUTF8':'1','PYTHONDONTWRITEBYTECODE':'1','LANGCHAIN_TRACING_V2':'false','EBRE_DATA':str(data)}
    for label,args in [('controls',[HERE/'controls.py',source,data,out/'controls']),('effects',[HERE/'verify.py',folder,data,folder/'verified.json']),('native',[HERE/'replay.py',folder,source,data,out/'native']),('joint-region',[BASE/'joint_region/region.py']),('core',[BASE/'release_audit/core.py',out/'core'])]:
        proc=subprocess.run([sys.executable,'-X','utf8','-B',*map(str,args)],cwd=ROOT,env=env,capture_output=True)
        log=out/(label+'.txt');log.write_bytes(proc.stdout+proc.stderr);checks.append(dict(check=label,exit=proc.returncode,sha256=hashlib.sha256(log.read_bytes()).hexdigest()))
        (out/'verification.json').write_text(json.dumps(checks,indent=2),encoding='utf8');print(label,proc.returncode,flush=True);proc.check_returncode()
    subprocess.run([sys.executable,'-X','utf8','-B',str(HERE/'analyze.py')],cwd=ROOT,env=env,check=True)
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('scratch',type=Path);p.add_argument('source',type=Path);p.add_argument('data',type=Path);a=p.parse_args();main(*[x.resolve() for x in [a.scratch,a.source,a.data]])
