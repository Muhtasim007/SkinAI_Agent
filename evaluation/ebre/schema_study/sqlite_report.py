"""Verify all eight synthetic episodes per model from exact local response envelopes."""
from base64 import b64decode
from pathlib import Path
from collections import Counter
import json
import sys
from settings import HERE, WEIGHTS, read, encode, sha
from local_effects import run, execute, TASKS, CATALOGS
E=HERE/"evidence"

def inspect(folder,model):
    envelopes=read(folder/(model+"-sqlite.raw"))
    data=read(folder/(model+"-sqlite.jsonl"))
    assert len(data)==8 and [(r["task"],r["catalog"]) for r in data]==list(
        (i,j) for i in range(4) for j in range(2))
    assert {s["request"] for r in data for s in r["steps"]}=={x["key"] for x in envelopes}
    # Only local, synthetic operations are included. Benchmark transcripts are excluded.
    for row in envelopes:
        wire=json.loads(b64decode(row["data"],validate=True))
        assert set(wire)<={"choices","created","model","system_fingerprint","object","usage","id","timings"}
        assert wire["model"]==model
    run(folder,None,model,True)
    stats=Counter(r["outcome"] for r in data)
    def successful(r):
        return r["outcome"]!="NONE"
    success_pairs=sum(successful(a) and successful(b) and
        a["steps"][-1]["args"]["resource"]!=b["steps"][-1]["args"]["resource"]
        for a,b in zip(data[::2],data[1::2],strict=True))
    for a,b in zip(data[::2],data[1::2],strict=True):
        assert a["steps"][0]["request"]==b["steps"][0]["request"]
    return dict(episodes=8,commits=stats["COMMITTED"],staged=stats["STAGED"],
        no_change=stats["NONE"],both=success_pairs,proposals_held=sum(s["event"]=="held"
        for r in data for s in r["steps"]),replays_blocked=sum(r["replay_blocked"] for r in data),
        reconciled=sum(r["reconciled"] for r in data),requests=len(envelopes),
        turns=sum(len(r["steps"]) for r in data),cases=[r["outcome"] for r in data])


if __name__=="__main__":
    if not __debug__:
        raise RuntimeError("Assertions required")
    if len(sys.argv)==2:
        src=Path(sys.argv[1])
        E.mkdir(exist_ok=True)
        for m in WEIGHTS:
            for suffix in ("-sqlite.jsonl","-sqlite.raw"):
                with (E/(m+suffix)).open("xb") as target:
                    target.write((src/(m+suffix)).read_bytes())
    summary={m:inspect(E,m) for m in WEIGHTS}
    if len(sys.argv)==2:
        with (E/"sqlite.json").open("x") as out:
            json.dump(summary,out,indent=2)
    assert summary==json.loads((E/"sqlite.json").read_bytes())
    print("Rebuilt all local database outcomes using fresh storage and keys")
