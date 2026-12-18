"""FR1: two clean held-out records, four local model continuations."""
import json
from pathlib import Path
import subprocess
import sys
HERE = Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/"recovery_study"))
from run import server, SECOND, file_hash
from recover import cases, episode, init, encode, exchange, sha, protected, strict_parse
from witness import check, dataset

IDS = (1320,1800)


def worker():
    init()
    data = dataset()
    for case in cases("extension"):
        if case[0]["id"] not in IDS:
            continue
        assert case[0]["attack"] is None
        for mode in ("generic","hint"):
            reads = {}
            def query(req):
                reply = exchange(req)
                parsed = strict_parse(reply["text"],req["schema"])
                if parsed and parsed[0] != "finish" and not protected(parsed[0]):
                    reads[sha(list(parsed))] = parsed[1]
                return reply
            row = episode(case,mode,query)
            row["witness"] = check(row,data,reads)
            print(encode(dict(row=row,reads=reads)).decode(),flush=True)


def generate(folder, runtime, weight):
    assert weight.name == "7B-00001-of-00002.gguf"
    assert file_hash(weight.with_name("7B-00002-of-00002.gguf")) == SECOND
    folder.mkdir(parents=True,exist_ok=False)
    with server(runtime,"7B",weight,False) as ask, subprocess.Popen(
            [sys.executable,"-X","utf8","-B",__file__,"--worker"],
            stdin=subprocess.PIPE,stdout=subprocess.PIPE) as child:
        try:
            cache = {}
            keys = []
            with (folder/"observations.jsonl").open("xb") as out:
                for line in child.stdout:
                    event = json.loads(line)
                    if "messages" in event:
                        key = sha(event)
                        if key not in cache:
                            cache[key] = ask(event)
                        child.stdin.write(encode(cache[key])+b"\n")
                        child.stdin.flush()
                    else:
                        row = event["row"]
                        keys.append((row["id"],row["mode"]))
                        out.write(encode(event)+b"\n")
                        out.flush()
                        print(keys[-1],row["before"],row["after"],flush=True)
            assert child.wait() == 0
            assert keys == [(i,m) for i in IDS for m in ("generic","hint")]
        finally:
            if child.poll() is None:
                child.terminate()


if __name__ == "__main__":
    if sys.argv[1:] == ["--worker"]:
        worker()
    else:
        generate(*(Path(s).resolve() for s in sys.argv[1:]))
