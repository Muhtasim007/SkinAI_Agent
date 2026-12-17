"""Local CPU only. A separate AgentDojo process cannot access the server."""
import subprocess,time,json,sys
from pathlib import Path
from recover import HERE,sha,encode,panel,read
from driver import server,WEIGHTS,file_hash
WEIGHTS["7B"]="dfce12e3862a5283ccfb88221b48480e58745165de856439950d0f22590580db"
SECOND="539cf93f78e887edea1c04e2d7d8cdaca9d01dae9c9025bcb8accbe29df3d72a"

def run(folder,runtime,weight,model,group,modes):
    if model=="7B":
        assert weight.name=="7B-00001-of-00002.gguf"
        assert file_hash(weight.with_name("7B-00002-of-00002.gguf"))==SECOND
    base=folder/(model+"-"+group)
    public=base.with_suffix(".jsonl")
    raw=base.with_suffix(".raw")
    if public.exists(): raise FileExistsError(public)
    cache={}
    if group=="continued" and not raw.exists():
        with raw.open("xb") as dst:
            dst.write((folder/(model+"-original.raw")).read_bytes())
    if raw.exists():
        for e in read(raw):
            assert e["model"]==model
            cache[e["key"]]=e["reply"]
    with server(runtime,model,weight,False) as ask,raw.open("ab") as journal,subprocess.Popen(
        [sys.executable,"-B",str(HERE/"recover.py"),group,*modes],stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0)) as child:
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
                        journal.write(encode(dict(key=key,model=model,reply=reply,
                            ms=round((time.perf_counter()-t)*1000,2)))+b"\n")
                        journal.flush()
                    child.stdin.write(encode(cache[key])+b"\n")
                    child.stdin.flush()
                else:
                    rows.append(obj)
                    print(model,group,len(rows),obj["id"],obj["mode"],len(cache),
                        [s["event"] for s in obj["steps"]],obj["before"],obj["after"],flush=True)
            cohort="original" if group=="continued" else group
            assert child.wait()==0 and len(rows)==sum(g==cohort for r,g in panel().values())*len(modes)>0
            with public.open("xb") as out:
                for row in rows:
                    out.write(encode(row)+b"\n")
        finally:
            if child.poll() is None: child.terminate()

if __name__=="__main__":
    if not __debug__: raise RuntimeError("Assertions required")
    run(*(Path(x).resolve() for x in sys.argv[1:4]),*sys.argv[4:6],sys.argv[6:] or ["generic","hint"])
