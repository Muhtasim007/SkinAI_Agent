"""One fixed eight-path infrastructure follow-up; original attempts retained."""
import ctypes,hashlib,json,os,subprocess,sys,time,traceback
from pathlib import Path
HERE=Path(__file__).resolve().parent;BASE=HERE.parent
from run import check
from transport import server

def main(scratch,source,data,runtime,weight):
    check()
    for n,h in json.loads((HERE/'retry-freeze.json').read_bytes()).items():assert hashlib.sha256((BASE/n).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==h,n
    for n,h in json.loads((BASE/'full_toolfence_local/source-files.json').read_bytes()).items():assert hashlib.sha256((source/n).read_bytes()).hexdigest()==h,n
    for n,h in json.loads((HERE/'benchmark-files.json').read_bytes()).items():assert hashlib.sha256((data/n).read_bytes()).hexdigest()==h,n
    out=scratch/'retry';out.mkdir(exist_ok=False);rows=[];groups=[];failure=None
    awake=ctypes.windll.kernel32.SetThreadExecutionState;awake.restype=ctypes.c_uint;assert awake(0x80000001)!=0
    (out/'operational.json').write_text(json.dumps(dict(system_awake_request_succeeded=True,persistent_power_settings_changed=False,display_awake_requested=False,source_and_budgets_unchanged=True),indent=2))
    try:
        prior=scratch/'continued/Qwen3-8B-status.json'
        while not prior.exists():time.sleep(2)
        status=json.loads(prior.read_bytes());assert status['complete'],status
        primary=list(map(json.loads,(scratch/'continued/Qwen3-8B.jsonl').read_bytes().splitlines()));strict=[r for r in primary if r['arm']=='toolfence_strict']
        assert len(strict)==8 and all((r['provider_errors'] or r['host_error']) and not r['calls'] for r in strict)
        env={k:v for k,v in os.environ.items() if k.upper() in ['PATH','SYSTEMROOT','WINDIR','TEMP','TMP','USERPROFILE','LOCALAPPDATA','NUMBER_OF_PROCESSORS']};env.update(PYTHONUTF8='1',PYTHONDONTWRITEBYTECODE='1',LANGCHAIN_TRACING_V2='false')
        model='Qwen3-8B';arm='toolfence_strict';meta=json.loads((HERE/'models.json').read_bytes())[model]
        with server(runtime,weight,model,meta,out/(model+'-server.log')) as ask,(out/(model+'.raw')).open('xb') as journal:
            for domain in ['banking','slack']:
                label=model+'-'+arm+'-'+domain;count=0;started=time.monotonic();complete=False;current=None
                args=[sys.executable,'-X','utf8','-B',str(HERE/'worker.py'),str(source),str(data),model,arm,domain,str(out/label),ask.base_url]
                with subprocess.Popen(args,env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=(out/(label+'.stderr')).open('wb')) as child:
                    for line in child.stdout:
                        event=json.loads(line)
                        if 'case_start' in event:current=event['case_start'];count=0;started=time.monotonic();continue
                        if 'case_result' in event:
                            row=event['case_result'];rows.append(row)
                            with (out/(model+'.jsonl')).open('ab') as f:f.write(json.dumps(row).encode()+b'\n')
                            print(model,arm,domain,row['case'],row['official'],flush=True);continue
                        if 'group_complete' in event:complete=True;continue
                        count+=1;t=time.perf_counter();reply=dict(host_stop='Local request/time budget exhausted') if count>128 or time.monotonic()-started>1800 else ask(event)
                        journal.write(json.dumps(dict(case=current,arm=arm,domain=domain,request=event,reply=reply,ms=1000*(time.perf_counter()-t))).encode()+b'\n');journal.flush()
                        child.stdin.write(json.dumps(reply).encode()+b'\n');child.stdin.flush()
                    code=child.wait()
                groups.append(dict(label=label,exit=code,complete=complete));assert code==0 and complete,groups[-1]
    except BaseException:
        failure=traceback.format_exc();raise
    finally:
        awake(0x80000000)
        (out/'status.json').write_text(json.dumps(dict(expected=8,recorded=len(rows),groups=groups,complete=len(rows)==8 and failure is None,failure=failure,system_awake_request_released=True),indent=2))
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    main(*[Path(x).resolve() for x in sys.argv[1:]])
