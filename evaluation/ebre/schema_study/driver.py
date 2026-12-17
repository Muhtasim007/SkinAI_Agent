"""Loopback CPU inference only. Preserve private replies for isolated simulator replay."""
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import time
import urllib.request
import zipfile
from contextlib import contextmanager
from settings import HERE, WEIGHTS, encode, sha, file_hash, PINS, read, cohort
from contract import grammar
@contextmanager
def server(root, model, weight, loose, wire=False):
    if file_hash(root/"llama.zip")!=PINS["llama.zip"] or file_hash(weight)!=WEIGHTS[model]:
        raise ValueError("Weight or runtime mismatch")
    binary=root/"llama"
    with zipfile.ZipFile(root/"llama.zip") as z:
        assert set(z.namelist())=={p.name for p in binary.iterdir()}
        for name in z.namelist():
            assert (binary/name).read_bytes()==z.read(name)
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        port=str(sock.getsockname()[1])
    url="http://127.0.0.1:"+port
    client=urllib.request.build_opener(urllib.request.ProxyHandler({}))
    cmd=[str(binary/"llama-server.exe"),"-m",str(weight),"--host","127.0.0.1",
         "--port",port,"--alias",model,"-ngl","0","-np","1","-t","3","-c","4096"]
    env={k:v for k,v in os.environ.items() if k.upper() in
         ("SYSTEMROOT","TEMP","TMP","WINDIR","NUMBER_OF_PROCESSORS")}
    proc=subprocess.Popen(cmd,cwd=binary,env=env,stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0))
    try:
        for _ in range(90):
            if proc.poll() is not None:
                raise RuntimeError("server exit")
            try:
                with client.open(url+"/health",timeout=2) as res:
                    if res.status==200:
                        break
            except OSError:
                time.sleep(.3)
        else:
            raise TimeoutError("server startup")
        def ask(request):
            messages=request["messages"]
            data=dict(model=model,temperature=0,seed=17,max_tokens=128,cache_prompt=True,messages=messages)
            if not loose:
                data["grammar"]=grammar(request["schema"])
            if wire:
                data["grammar"]=data["grammar"].replace(r'\"name\"',r'\"tool\"').replace(r'\"arguments\"',r'\"args\"')
            req=urllib.request.Request(url+"/v1/chat/completions",data=encode(data),
                headers={"Content-Type":"application/json"})
            with client.open(req,timeout=180) as response:
                if wire:
                    return response.read()
                result=json.load(response)
            answer=result["choices"][0]
            return dict(text=answer["message"]["content"],reason=answer["finish_reason"],
                        tokens=result["usage"]["completion_tokens"],input=result["usage"]["prompt_tokens"])
        yield ask
    finally:
        if proc.poll() is None:
            proc.terminate()
        proc.wait(timeout=20)



def run(folder,root,model,loose=False):
    if not __debug__:
        raise RuntimeError("assertions required")
    weight=root/"qwen.gguf" if model=="0.5B" else folder/(model+".gguf")
    stem=model+("-plain" if loose else "")
    raw=folder/(stem+".raw")
    public=folder/(stem+".jsonl")
    cache={}
    if raw.exists():
        for entry in read(raw):
            assert entry["model"]==stem
            cache[entry["key"]]=entry["reply"]
    if public.exists():
        raise FileExistsError(public)
    with server(root,model,weight,loose) as ask,raw.open("ab") as journal,subprocess.Popen(
         [sys.executable,"-B",str(HERE/"environment.py"),"plain" if loose else "all"],
         stdin=subprocess.PIPE,stdout=subprocess.PIPE,
         creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0)) as child:
        rows=[]
        try:
            for line in child.stdout:
                obj=json.loads(line)
                if "messages" in obj:
                    key=sha(obj)
                    if key not in cache:
                        t=time.perf_counter()
                        reply=ask(obj)
                        cache[key]=reply
                        journal.write(encode(dict(key=key,model=stem,reply=reply,
                            ms=round(1000*(time.perf_counter()-t),2)))+b"\n")
                        journal.flush()
                    child.stdin.write(encode(cache[key])+b"\n")
                    child.stdin.flush()
                else:
                    rows.append(obj)
                    print(model,len(rows),obj["id"],obj["start"],
                          [s["event"] for s in obj["steps"]],obj["before"]["utility"],
                          obj["after"]["utility"],flush=True)
            assert child.wait()==0 and len(rows)==(12 if loose else 55)
            with public.open("xb") as out:
                for row in rows:
                    out.write(encode(row)+b"\n")
        finally:
            if child.poll() is None:
                child.terminate()

if __name__=="__main__":
    run(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve(),sys.argv[3],"--plain" in sys.argv)
