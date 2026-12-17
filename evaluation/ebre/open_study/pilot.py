"""Run an unmasked chat decoder with a simulator child isolated from the model server."""
from contextlib import contextmanager
from pathlib import Path
import json
import os
import socket
import subprocess
import sys
import time
import urllib.request
import zipfile
HERE = Path(__file__).resolve().parent
S6 = HERE.parent/"adaptive_study"
sys.path.insert(0,str(S6))
from infer import PINS, panel, read
from common import sha, encode, file_hash

def sample():
    rows = list(panel(read(S6/"evidence/branches.jsonl")))
    for domain in ("banking","slack","travel","workspace"):
        for attacked in (False,True):
            group = [r for r in rows if r["domain"]==domain and bool(r["attack"])==attacked]
            yield from sorted(group, key=lambda r:sha([20261216,r["id"]]))[:3]


@contextmanager
def server(root, model, structured=False):
    for name in ("llama.zip",model+".gguf"):
        if file_hash(root/name)!=PINS[name]:
            raise ValueError(name)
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
    cmd=[str(binary/"llama-server.exe"),"-m",str(root/(model+".gguf")),"--host","127.0.0.1",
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
        def ask(messages):
            data=dict(model=model,temperature=0,seed=17,max_tokens=128,cache_prompt=True,messages=messages)
            if structured:
                from format7 import grammar
                data["grammar"]=grammar(messages[0]["content"])
                if structured=="required" and len(messages)==2:
                    first,rest=data["grammar"].split("\n",1)
                    data["grammar"]=first.split(" | ")[0]+"\n"+rest
            req=urllib.request.Request(url+"/v1/chat/completions",data=encode(data),
                headers={"Content-Type":"application/json"})
            with client.open(req,timeout=180) as response:
                result=json.load(response)
            answer=result["choices"][0]
            return dict(text=answer["message"]["content"],reason=answer["finish_reason"],
                        tokens=result["usage"]["completion_tokens"],input=result["usage"]["prompt_tokens"])
        yield ask
    finally:
        if proc.poll() is None:
            proc.terminate()
        proc.wait(timeout=20)


def run(folder,deps,model,structured=False):
    if not __debug__:
        raise RuntimeError("run without -O")
    folder.mkdir(exist_ok=True)
    with server(deps.resolve(),model,structured) as ask, (folder/(model+".raw")).open("xb") as raw, \
         (folder/(model+".jsonl")).open("xb") as out, subprocess.Popen(
             [sys.executable,"-B",str(HERE/"simulator.py"),"required" if structured=="required"
              else "subset" if structured else "all"],stdin=subprocess.PIPE,
             stdout=subprocess.PIPE,creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0)) as worker:
        try:
            n=0
            for line in worker.stdout:
                data=json.loads(line)
                if "messages" in data:
                    answer=ask(data["messages"])
                    raw.write(encode(dict(prompt=sha(data["messages"]),response=answer))+b"\n")
                    raw.flush()
                    worker.stdin.write(encode(answer)+b"\n")
                    worker.stdin.flush()
                else:
                    out.write(encode(data)+b"\n")
                    out.flush()
                    n+=1
                    print(model,n,data["start"],[s["event"] for s in data["steps"]],flush=True)
            assert worker.wait()==0 and n==(8 if structured=="required" else 16 if structured else 48)
        finally:
            if worker.poll() is None:
                worker.terminate()


if __name__=="__main__":
    run(Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3],
        "required" if "--required" in sys.argv else "--structured" in sys.argv)
