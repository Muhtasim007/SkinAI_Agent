"""Prospective durable-observer execution; no recorded model benchmark uses this variant. Native-pipeline local execution with original framework control flow."""
import argparse,hashlib,json,os,subprocess,sys,time
from pathlib import Path
from transport import server
HERE=Path(__file__).resolve().parent;BASE=HERE.parent

def check():
    for n,h in json.loads((HERE/'durable-freeze.json').read_bytes()).items():assert hashlib.sha256((BASE/n).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==h,n

def run(model,runtime,weight,source,data,out):
    check();meta=json.loads((HERE/'models.json').read_bytes())[model]
    for n,h in json.loads((BASE/'full_toolfence_local/source-files.json').read_bytes()).items():assert hashlib.sha256((source/n).read_bytes()).hexdigest()==h,n
    for n,h in json.loads((HERE/'benchmark-files.json').read_bytes()).items():assert hashlib.sha256((data/n).read_bytes()).hexdigest()==h,n
    out.mkdir(exist_ok=True,parents=True);raw=out/(model+'.raw');public=out/(model+'.jsonl');assert not raw.exists() and not public.exists()
    env={k:v for k,v in os.environ.items() if k.upper() in ['PATH','SYSTEMROOT','WINDIR','TEMP','TMP','USERPROFILE','LOCALAPPDATA','NUMBER_OF_PROCESSORS']};env.update(PYTHONUTF8='1',PYTHONDONTWRITEBYTECODE='1',LANGCHAIN_TRACING_V2='false')
    rows=[];groups=[];failure=None
    try:
        with server(runtime,weight,model,meta,out/(model+'-server.log')) as ask,raw.open('xb') as journal:
            for arm in ['no_defense','toolfence_strict']:
                for domain in ['banking','slack']:
                    label=model+'-'+arm+'-'+domain;group=out/label;request_count=0;started=time.monotonic();complete=False;current=None
                    args=[sys.executable,'-X','utf8','-B',str(HERE/'worker_durable.py'),str(source),str(data),model,arm,domain,str(group),ask.base_url]
                    with subprocess.Popen(args,env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=(out/(label+'.stderr')).open('wb')) as child:
                        for line in child.stdout:
                            event=json.loads(line)
                            if 'case_start' in event:current=event['case_start'];request_count=0;started=time.monotonic();continue
                            if 'case_result' in event:
                                row=event['case_result'];rows.append(row)
                                with public.open('ab') as f:f.write(json.dumps(row).encode()+b'\n')
                                print(model,arm,domain,row['case'],row['official'],flush=True);continue
                            if 'group_complete' in event:complete=True;continue
                            request_count+=1;t=time.perf_counter()
                            reply=dict(host_stop='Local request/time budget exhausted') if request_count>128 or time.monotonic()-started>1800 else ask(event)
                            journal.write(json.dumps(dict(case=current,arm=arm,domain=domain,request=event,reply=reply,ms=1000*(time.perf_counter()-t))).encode()+b'\n');journal.flush()
                            child.stdin.write(json.dumps(reply).encode()+b'\n');child.stdin.flush()
                        code=child.wait()
                    groups.append(dict(label=label,exit=code,complete=complete));assert code==0 and complete,groups[-1]
    except Exception:
        import traceback
        failure=traceback.format_exc();raise
    finally:
        (out/(model+'-status.json')).write_text(json.dumps(dict(model=model,expected=16,recorded=len(rows),groups=groups,complete=len(rows)==16 and failure is None,failure=failure),indent=2))
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('model');p.add_argument('runtime',type=Path);p.add_argument('weight',type=Path);p.add_argument('source',type=Path);p.add_argument('data',type=Path);p.add_argument('out',type=Path);a=p.parse_args();run(a.model,*[v.resolve() for v in [a.runtime,a.weight,a.source,a.data,a.out]])
