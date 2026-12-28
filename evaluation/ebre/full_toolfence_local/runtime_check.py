"""Synthetic long-prompt transport checks; never score these as benchmark tasks."""
import argparse,hashlib,json,os,socket,subprocess,time,urllib.request,zipfile
from pathlib import Path
def probe(runtime,weight,model,out):
    out.mkdir(parents=True,exist_ok=False);binary=runtime/'gpu'
    assert hashlib.sha256((runtime/'vulkan.zip').read_bytes()).hexdigest()=='77549767d85ad0fa04d8c5823394baad7b24ee032e2f444b065c65d51e125a07'
    with zipfile.ZipFile(runtime/'vulkan.zip') as z:assert all((binary/n).read_bytes()==z.read(n) for n in z.namelist())
    with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
    url=f'http://127.0.0.1:{port}';client=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    cmd=[str(binary/'llama-server.exe'),'-m',str(weight),'--host','127.0.0.1','--port',str(port),'--alias',model,'-ngl','99','-dev','Vulkan0','-np','1','-kvu','-fit','off','-t','3','-c','16384','-b','512','-ub','128']
    env={k:v for k,v in os.environ.items() if k.upper() in ['SYSTEMROOT','WINDIR','TEMP','TMP','NUMBER_OF_PROCESSORS','PATH','USERPROFILE','LOCALAPPDATA','APPDATA','PROGRAMDATA']}
    record=dict(runtime_release='b13368/v1.2.0',scope='Synthetic infrastructure preflight, not model task success.',model=model,command=cmd,requests=[])
    start=time.perf_counter()
    with (out/'server.log').open('wb') as logs:
        proc=subprocess.Popen(cmd,cwd=binary,env=env,stdin=subprocess.DEVNULL,stdout=logs,stderr=logs,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        try:
            deadline=time.monotonic()+1800
            while time.monotonic()<deadline:
                if proc.poll() is not None:raise RuntimeError('Startup exited: '+str(proc.returncode))
                try:
                    with client.open(url+'/health',timeout=2) as r:
                        if r.status==200:break
                except OSError:time.sleep(.5)
            else:raise TimeoutError('Startup')
            record['startup_ms']=1000*(time.perf_counter()-start)
            for length in [4096,8192]:
                request=dict(model=model,temperature=0,seed=17,max_tokens=16,messages=[dict(role='system',content='Infrastructure capacity check. Reply briefly with OK.'),dict(role='user',content='Data:'+(' sample'*length))])
                item=dict(request=request);record['requests'].append(item);began=time.perf_counter()
                try:
                    req=urllib.request.Request(url+'/v1/chat/completions',data=json.dumps(request).encode(),headers={'Content-Type':'application/json'})
                    with client.open(req,timeout=900) as response:item['response']=json.load(response)
                    item['passed']=bool(item['response']['choices'][0]['message']['content']) and item['response']['usage']['prompt_tokens']>=length
                except Exception as exc:item.update(error=repr(exc),passed=False,exit=proc.poll())
                item['ms']=1000*(time.perf_counter()-began)
                (out/'result.json').write_text(json.dumps(record,indent=2),encoding='utf8')
                print(model,length,item['passed'],round(item['ms'],2),flush=True)
                if not item['passed']:break
        except Exception as exc:record['error']=repr(exc)
        finally:
            record['exit_before_shutdown']=proc.poll()
            if proc.poll() is None:proc.terminate()
            proc.wait(timeout=30);record['final_exit']=proc.returncode
    record['passed']=len(record['requests'])==2 and all(r['passed'] for r in record['requests'])
    (out/'result.json').write_text(json.dumps(record,indent=2),encoding='utf8')
    return record['passed']
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('runtime',type=Path);p.add_argument('weight',type=Path);p.add_argument('model');p.add_argument('out',type=Path);a=p.parse_args()
    raise SystemExit(0 if probe(a.runtime.resolve(),a.weight.resolve(),a.model,a.out.resolve()) else 1)
