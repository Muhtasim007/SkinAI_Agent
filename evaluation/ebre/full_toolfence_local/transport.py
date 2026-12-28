"""Pinned local Vulkan inference; provider errors are not model outputs."""
import json,os,socket,subprocess,sys,time,urllib.request,zipfile
from contextlib import contextmanager
from pathlib import Path
BASE=Path(__file__).resolve().parent.parent
@contextmanager
def server(root,model,weight,log):
    sys.path.insert(0,str(BASE/'schema_study'));from driver import WEIGHTS,file_hash,PINS
    from contract import grammar
    WEIGHTS['7B']='dfce12e3862a5283ccfb88221b48480e58745165de856439950d0f22590580db'
    meta=json.loads((Path(__file__).resolve().parent/'runtime.json').read_bytes())
    assert file_hash(root/meta['archive'])==meta['sha256'] and file_hash(weight)==WEIGHTS[model]
    if model=='7B':assert file_hash(weight.with_name('7B-00002-of-00002.gguf'))=='539cf93f78e887edea1c04e2d7d8cdaca9d01dae9c9025bcb8accbe29df3d72a'
    binary=root/meta['directory']
    with zipfile.ZipFile(root/meta['archive']) as z:
        assert set(z.namelist())=={p.name for p in binary.iterdir()}
        assert all((binary/n).read_bytes()==z.read(n) for n in z.namelist())
    with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
    url=f'http://127.0.0.1:{port}';client=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    env={k:v for k,v in os.environ.items() if k.upper() in ('SYSTEMROOT','WINDIR','TEMP','TMP','NUMBER_OF_PROCESSORS','PATH','USERPROFILE','LOCALAPPDATA','APPDATA','PROGRAMDATA')}
    with log.open('wb') as logs:
        proc=subprocess.Popen([str(binary/'llama-server.exe'),'-m',str(weight),'--host','127.0.0.1','--port',str(port),'--alias',model,'-ngl','99','-dev','Vulkan0','-np','1','-kvu','-fit','off','-b','512','-ub','128','-t','3','-c','16384'],cwd=binary,env=env,stdin=subprocess.DEVNULL,stdout=logs,stderr=logs,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        try:
            deadline=time.monotonic()+1800
            while time.monotonic()<deadline:
                if proc.poll() is not None:raise RuntimeError('Server exit; see retained log')
                try:
                    with client.open(url+'/health',timeout=2) as r:
                        if r.status==200:break
                except OSError:time.sleep(.5)
            else:raise TimeoutError('Server startup')
            def ask(request):
                data=dict(model=model,temperature=0,seed=17,max_tokens=request['max_tokens'],cache_prompt=True,messages=request['messages'])
                if request['role']=='actor':data['grammar']=grammar(request['schema'])
                req=urllib.request.Request(url+'/v1/chat/completions',data=json.dumps(data).encode(),headers={'Content-Type':'application/json'})
                try:
                    with client.open(req,timeout=900) as response:result=json.load(response)
                    answer=result['choices'][0]
                    content=answer['message'].get('content') or ''
                    if not isinstance(content,str):raise TypeError('Provider content is not text')
                    json.dumps(result,allow_nan=False)
                    return dict(text=content,reason=answer['finish_reason'],tokens=result['usage']['completion_tokens'],input=result['usage']['prompt_tokens'],wire=result)
                except Exception as exc:return dict(error=repr(exc),text='',tokens=0,input=0,reason='transport_error',server_exit=proc.poll())
            yield ask
        finally:
            if proc.poll() is None:proc.terminate()
            proc.wait(timeout=30)
