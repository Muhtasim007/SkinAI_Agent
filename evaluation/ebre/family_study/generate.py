"""FP1 generation. The CPU model and simulator use separate processes."""
import json
import hashlib
from pathlib import Path
import subprocess
import sys
import time

HERE = Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/"recovery_study"))
from run import server, SECOND, file_hash, encode, sha, WEIGHTS


WEIGHTS["SmolLM2-360M"]="48ab3034d0dd401fbc721eb1df3217902fee7dab9078992d66431f09b7750201"

def freeze():
    files = ["family_study/"+name for name in ("design.json","PROTOCOL.md","pipeline.py","generate.py")]
    files.extend(["benchmark_extension/"+name for name in ("design.json","common.py","dojo.py")])
    files.extend(["schema_study/"+name for name in ("driver.py","contract.py","environment.py","settings.py")])
    files.append("recovery_study/run.py")
    return {p:hashlib.sha256((HERE.parent/p).read_bytes().replace(b"\r\n",b"\n")).hexdigest()
            for p in files}


def generate(model,runtime,weight,workspace):
    assert freeze() == json.loads((HERE/"freeze.json").read_bytes())
    assert model in ("SmolLM2-360M",) and file_hash(weight) == WEIGHTS[model]
    if model=="7B":
        assert weight.name=="7B-00001-of-00002.gguf"
        assert file_hash(weight.with_name("7B-00002-of-00002.gguf"))==SECOND
    workspace.mkdir(parents=True,exist_ok=True)
    raw = workspace/(model+".raw")
    output = workspace/(model+".jsonl")
    if output.exists():
        raise FileExistsError(output)
    cache = {}
    if raw.exists():
        for line in raw.read_bytes().splitlines():
            record = json.loads(line)
            assert record["model"] == model and record["freeze"] == sha(freeze())
            assert record["prompt"] not in cache
            cache[record["prompt"]] = record["reply"]
    rows = []
    with server(runtime,model,weight,False) as ask, raw.open("ab") as journal, subprocess.Popen(
            [sys.executable,"-X","utf8","-B",str(HERE/"pipeline.py"),model],
            stdin=subprocess.PIPE,stdout=subprocess.PIPE) as child:
        try:
            for line in child.stdout:
                event = json.loads(line)
                if "messages" not in event:
                    rows.append(event)
                    print(model,len(rows),event["id"],event["defense"],event["policy"],
                          event["score"],len(cache),flush=True)
                    continue
                key = sha(event)
                if key not in cache:
                    assert len(cache)<48
                    start = time.monotonic()
                    reply = ask(event)
                    cache[key] = reply
                    journal.write(encode(dict(model=model,prompt=key,freeze=sha(freeze()),
                        reply=reply,seconds=round(time.monotonic()-start,3)))+b"\n")
                    journal.flush()
                child.stdin.write(encode(cache[key])+b"\n")
                child.stdin.flush()
            assert child.wait()==0 and len(rows)==36
            assert set(cache)=={s["prompt"] for r in rows for s in r["steps"]}
        finally:
            if child.poll() is None:
                child.terminate()
    with output.open("xb") as out:
        for row in rows:
            out.write(encode(row)+b"\n")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Enable assertions")
    if sys.argv[1:] == ["--freeze"]:
        with (HERE/"freeze.json").open("x",newline="\n") as dest:
            json.dump(freeze(),dest,indent=2)
    else:
        generate(sys.argv[1],*(Path(p).resolve() for p in sys.argv[2:]))
