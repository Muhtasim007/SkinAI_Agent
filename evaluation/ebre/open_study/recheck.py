"""Replay fresh chat outputs with no model connected. Never export raw generations."""
import sys
from pathlib import Path
from pilot import S6, read, sha, encode
import dojo
from common import check_archive
from simulator import episodes, run_episode

def compare(folder):
    results={}
    for key,n in [("branches",2178),("tau",1980),("defenses",2904),("separation",291)]:
        original=read(S6/"evidence"/(key+".jsonl"))
        fresh=read(folder/(key+".jsonl"))
        assert len(fresh)==n and fresh==original
        results[key]=dict(rows=n,sha256=sha(fresh))
    return results

def check(root):
    repeated=compare(root/"repeat")
    check_archive(dojo.SOURCE,"dojo")
    dojo.initialize()
    verified={}
    for mode in ("generation","structured","required"):
        pairs={}
        for model in ("qwen","smol"):
            base=root/mode/model
            data=read(base.with_suffix(".jsonl"))
            assert len(data)==dict(generation=48,structured=16,required=8)[mode]
            pairs[model]=(iter(data),iter(read(base.with_suffix(".raw"))))
        n=0
        for args in episodes(mode!="generation"):
            if mode=="required" and args[-1]!="recovery":
                continue
            for model,(rows,answers) in pairs.items():
                def ask(messages):
                    x=next(answers)
                    assert x["prompt"]==sha(messages)
                    return x["response"]
                record=next(rows)
                fresh=run_episode(*args,ask)
                assert fresh==record,(model,mode,record["id"])
                n+=1
        for rows,answers in pairs.values():
            assert next(rows,None) is None and next(answers,None) is None
        verified[mode]=n
    report=dict(repeat=repeated,verified=verified)
    print(report)
    with (root/"checks.json").open("xb") as out:
        out.write(encode(report)+b"\n")


if __name__=="__main__":
    if not __debug__:
        raise RuntimeError("assertions required")
    check(Path(sys.argv[1]))
