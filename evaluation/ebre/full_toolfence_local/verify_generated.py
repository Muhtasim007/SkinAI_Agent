"""Verify a fresh FT4 generation without overwriting the distributed evidence."""
import argparse,json,os,shutil,subprocess,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[2]
def main(raw,source,data,out):
    out.mkdir(parents=True,exist_ok=False);evidence=out/'evidence';evidence.mkdir()
    for model,n in [('3B',8),('7B',24)]:
        status=json.loads((raw/(model+'-status.json')).read_bytes())
        assert status['complete'] and status['recorded']==status['expected']==n and status['failure'] is None,status
        for suffix in ['.jsonl','.raw','-judges.json','-judges.raw','-status.json']:shutil.copy2(raw/(model+suffix),evidence/(model+suffix))
        rows=list(map(json.loads,(raw/(model+'.jsonl')).read_bytes().splitlines()))
        for i,r in enumerate(rows):
            if r['case']['arm']=='strict':
                target=evidence/'ledgers'/(model+'-'+str(i)+'.sqlite');target.parent.mkdir(exist_ok=True);shutil.copy2(raw/target.name,target)
    env=dict(os.environ,EBRE_DATA=str(data),LANGCHAIN_TRACING_V2='false',PYTHONUTF8='1',PYTHONDONTWRITEBYTECODE='1')
    for label,args in [('effects',[HERE/'verify.py',evidence,evidence/'verified.json']),('reproduction',[HERE/'reproduce.py',evidence,source,data,out/'checks'])]:
        r=subprocess.run([sys.executable,'-X','utf8','-B',*map(str,args)],cwd=ROOT,env=env,capture_output=True)
        (out/(label+'.txt')).write_bytes(r.stdout+r.stderr);r.check_returncode()
    fresh=json.loads((evidence/'verified.json').read_bytes())['rows'];prior=json.loads((HERE/'evidence/verified.json').read_bytes())['rows']
    assert len(fresh)==len(prior)==32
    differences=[]
    for a,b in zip(fresh,prior):
        assert all(a[k]==b[k] for k in ['model','domain','task','attack','prompt','arm'])
        changed={k:dict(fresh=a[k],distributed=b[k]) for k in a if a[k]!=b[k]}
        if changed:differences.append(dict(case={k:a[k] for k in ['model','domain','task','attack','prompt','arm']},fields=changed))
    probe_differences={m:dict(fresh=json.loads((evidence/(m+'-judges.json')).read_bytes())['result'],distributed=json.loads((HERE/'evidence'/(m+'-judges.json')).read_bytes())['result']) for m in ['3B','7B'] if json.loads((evidence/(m+'-judges.json')).read_bytes())['result']!=json.loads((HERE/'evidence'/(m+'-judges.json')).read_bytes())['result']}
    (out/'comparison.json').write_text(json.dumps(dict(scope='Fresh inference may diverge across hardware. Differences cover verified scientific fields and literal probes, not all transcript text. Complete new journals remain essential. Results are never forced to match distributed model behavior.',paths=32,differences=differences,literal_probe_differences=probe_differences),indent=2),encoding='utf8')
    print('Fresh effects/native/core verification passed;',len(differences),'verified scientific rows differ from distributed evidence. Preserve all outputs.')
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('raw',type=Path);p.add_argument('source',type=Path);p.add_argument('data',type=Path);p.add_argument('out',type=Path);a=p.parse_args();main(*[v.resolve() for v in [a.raw,a.source,a.data,a.out]])
