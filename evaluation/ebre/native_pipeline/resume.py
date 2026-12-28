"""Resume at native suite/arm group boundaries after external process loss.
The frozen worker/transport/source and per-case budgets are unchanged. Complete
banking results remain primary; the interrupted zero-row Slack group is retained.
"""
import json,os,subprocess,sys,time,traceback,hashlib
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from run import check
from transport import server

def resume(root):
    check();base=HERE.parent;prior=root/'run';out=root/'continued';out.mkdir(exist_ok=False)
    source=Path('tmp/toolfence-source/ToolFence_anonymous 3').resolve();data=Path('tmp/s9/clean/data').resolve();runtime=Path('tmp/vulkan-b13368').resolve()
    for n,h in json.loads((base/'full_toolfence_local/source-files.json').read_bytes()).items():assert hashlib.sha256((source/n).read_bytes()).hexdigest()==h,n
    for n,h in json.loads((HERE/'benchmark-files.json').read_bytes()).items():assert hashlib.sha256((data/n).read_bytes()).hexdigest()==h,n
    existing=list(map(json.loads,(prior/'Qwen2.5-7B.jsonl').read_bytes().splitlines()))
    assert len(existing)==5 and all(r['arm']=='no_defense' and r['domain']=='banking' for r in existing)
    (out/'interruption.json').write_text(json.dumps(dict(reason='Processes absent; no final status file; last raw request unfinished. External cause unknown.',retained_complete_paths=5,partial_group='Qwen2.5-7B-no_defense-slack',policy='Preserve original logs; restart zero-row suite group only; unchanged frozen worker and budgets'),indent=2))
    env={k:v for k,v in os.environ.items() if k.upper() in ['PATH','SYSTEMROOT','WINDIR','TEMP','TMP','USERPROFILE','LOCALAPPDATA','NUMBER_OF_PROCESSORS']};env.update(PYTHONUTF8='1',PYTHONDONTWRITEBYTECODE='1',LANGCHAIN_TRACING_V2='false')
    models=json.loads((HERE/'models.json').read_bytes())
    for model,weight in [('Qwen2.5-7B',Path('tmp/s9/7B-00001-of-00002.gguf').resolve()),('Qwen3-8B',root/'Qwen3-8B-Q4_K_M.gguf')]:
        rows=list(existing) if model=='Qwen2.5-7B' else [];failure=None;groups=[]
        public=out/(model+'.jsonl');public.write_bytes(b''.join(json.dumps(r).encode()+b'\n' for r in rows))
        try:
            with server(runtime,weight,model,models[model],out/(model+'-server.log')) as ask,(out/(model+'.raw')).open('xb') as journal:
                for arm in ['no_defense','toolfence_strict']:
                    for domain in ['banking','slack']:
                        if model=='Qwen2.5-7B' and arm=='no_defense' and domain=='banking':continue
                        label=model+'-'+arm+'-'+domain;group=out/label;count=0;started=time.monotonic();complete=False;current=None
                        args=[sys.executable,'-X','utf8','-B',str(HERE/'worker.py'),str(source),str(data),model,arm,domain,str(group),ask.base_url]
                        with subprocess.Popen(args,env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=(out/(label+'.stderr')).open('wb')) as child:
                            for line in child.stdout:
                                event=json.loads(line)
                                if 'case_start' in event:current=event['case_start'];count=0;started=time.monotonic();continue
                                if 'case_result' in event:
                                    row=event['case_result'];rows.append(row)
                                    with public.open('ab') as f:f.write(json.dumps(row).encode()+b'\n')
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
            (out/(model+'-status.json')).write_text(json.dumps(dict(model=model,expected=16,recorded=len(rows),groups=groups,complete=len(rows)==16 and failure is None,failure=failure),indent=2))
if __name__=='__main__':resume(Path(sys.argv[1]).resolve())
