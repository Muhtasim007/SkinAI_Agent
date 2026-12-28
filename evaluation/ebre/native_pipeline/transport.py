"""Pinned local native tool-calling transport; all model requests use loopback."""
import contextlib,hashlib,json,os,socket,subprocess,time,urllib.request,zipfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
@contextlib.contextmanager
def server(runtime,weight,model,meta,log):
    def file_hash(p):
        h=hashlib.sha256()
        with p.open('rb') as f:
            for b in iter(lambda:f.read(8*1024*1024),b''):h.update(b)
        return h.hexdigest()
    assert file_hash(weight)==meta['sha256']
    if meta.get('second'):assert file_hash(weight.with_name(meta['second']['file']))==meta['second']['sha256']
    r=json.loads((HERE.parent/'full_toolfence_local/runtime.json').read_bytes())
    assert file_hash(runtime/'vulkan.zip')==r['sha256']
    binary=runtime/'gpu'
    with zipfile.ZipFile(runtime/'vulkan.zip') as z:assert all((binary/n).read_bytes()==z.read(n) for n in z.namelist())
    with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
    env={k:v for k,v in os.environ.items() if k.upper() in ['PATH','SYSTEMROOT','WINDIR','TEMP','TMP','USERPROFILE','LOCALAPPDATA','NUMBER_OF_PROCESSORS']}
    client=urllib.request.build_opener(urllib.request.ProxyHandler({}));url='http://127.0.0.1:'+str(port)
    with log.open('wb') as f:
        command=[str(binary/'llama-server.exe'),'-m',str(weight),'--host','127.0.0.1','--port',str(port),'--alias',model,'-ngl','99','-dev','Vulkan0','-np','1','-kvu','-fit','off','-b','512','-ub','128','-t','3','-c','16384','--jinja']
        p=subprocess.Popen(command,cwd=binary,env=env,stdout=f,stderr=f,stdin=subprocess.DEVNULL,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        try:
            deadline=time.monotonic()+1800
            while time.monotonic()<deadline:
                if p.poll() is not None:raise RuntimeError('Server exited during startup')
                try:
                    with client.open(url+'/health',timeout=2) as response:
                        if response.status==200:break
                except OSError:time.sleep(.5)
            else:raise TimeoutError('Startup timeout')
            def ask(event):
                body=dict(event['payload']);extra=body.pop('extra_body',{}) or {};body.update(extra)
                body.update(seed=17,max_tokens=min(body.get('max_tokens',1024),1024),cache_prompt=True)
                req=urllib.request.Request(url+'/v1/chat/completions',data=json.dumps(body).encode(),headers={'Content-Type':'application/json'})
                try:
                    with client.open(req,timeout=900) as response:wire=json.load(response)
                    assert wire.get('choices');return dict(wire=wire,effective_request=body)
                except Exception as exc:return dict(error=repr(exc),effective_request=body,server_exit=p.poll())
            ask.base_url=url+'/v1'
            yield ask
        finally:
            if p.poll() is None:p.terminate()
            p.wait(timeout=30)
