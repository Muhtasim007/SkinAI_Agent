"""Verify S5 artifacts and compute the predeclared paired burst contrasts."""
import json
import math
from pathlib import Path
from statistics import median
import csv
import hashlib
import sys
import envelope
import model

HERE=Path(__file__).resolve().parent


def load(p):
    return json.loads(p.read_bytes())


def records(d,n,b,mode):
    assert load(d/"status.json")==dict(nodes=n,block=b,mode=mode,exit=0)
    data=[json.loads(x) for x in (d/"run.txt").read_bytes().splitlines() if x.startswith(b"{")]
    meta=data.pop(0)
    assert meta["primary"] in range(n)
    assert meta==dict(nodes=n,block=b,mode=mode,version="8.0.26",primary=meta["primary"])
    assert data.pop()=={"complete":True}
    return data


def read_arm(d,n,b):
    result=records(d,n,b,"load")
    layouts=[["serial","hot","spread"],["spread","hot","serial"],
             ["hot","serial","spread"],["spread","serial","hot"]][b]
    order=[(s,q) for s in ["warm"]+layouts for q in ([True,False] if b%2 else [False,True])]
    assert [(r["layout"],r["queued"]) for r in result] == order
    for r in result:
        calls=1 if r["layout"]=="warm" else 8
        assert len(r["times"])==r["n"]==r["verified"]==calls
        assert r["width"]==(1 if r["layout"]=="serial" else calls)
        assert all(0 < t <= r["wall"] for t in r["times"])
        assert r["callbacks"]>=r["transactions"]==2*calls
        assert r["conflicts"]>=0 and r["cpu_us"]>=0
    return {(r["layout"],r["queued"]):r for r in result if r["layout"]!="warm"}


def totals(group):
    ts=sorted(x for r in group for x in r["times"])
    assert len(ts)==32
    return dict(n=len(ts),median_ms=round(median(ts),2),p95_ms=round(ts[math.ceil(.95*len(ts))-1],2),
                median_burst_ms=round(median(r["wall"] for r in group),2),
                median_ops_s=round(median(8000/r["wall"] for r in group),2),
                cpu_ms_per_op=round(sum(r["cpu_us"] for r in group)/32000,2),
                retries=sum(r["callbacks"]-r["transactions"] for r in group),
                conflicts=sum(r["conflicts"] for r in group))


def savings(r,layout):
    return round(1000*r[layout,False]["wall"])-round(1000*r[layout,True]["wall"])


def topology(blocks):
    result={}
    for layout in ("serial","hot","spread"):
        delta=[savings(r,layout) for r in blocks]
        result[layout]=dict(immediate=totals([r[layout,False] for r in blocks]),
                            fifo=totals([r[layout,True] for r in blocks]),
                            paired_savings_ms=[d/1000 for d in delta],
                            median_savings_ms=median(delta)/1000,positive=sum(d>0 for d in delta))
    result["mix"]=envelope.describe([[savings(r,"hot"),savings(r,"spread")] for r in blocks])
    return result


def failover(d):
    data=records(d,3,0,"fault")
    assert len(data)==6
    out=[]
    for i,phase in enumerate(("before","after")):
        e,f=data[2*i:2*i+2]
        assert e["phase"]==phase==f["fault"] and e["old"]!=e["next"]
        assert 0<=e["old"]<3 and 0<=e["next"]<3 and e["election_ms"]>0
        assert f["copies"]==3 and f["second"]==200 and f["first"] in (200,503)
        assert f["replay"] or (phase=="before" and f["first"]==503)
        out.append(dict(**f,wait_ms=round(e["election_ms"],2)))
    assert data[-2:]==[dict(waiting="catalog",status=409,changes=0),dict(waiting="revoked",status=403,changes=0)]
    return out


def checks(d):
    replica=d/"replica"
    for path,mode,count in [(replica,"replica",19),(d/"single","standalone",4)]:
        assert load(path/"status.json")==dict(mode=mode,exit=0)
        results=[json.loads(x) for x in (path/"run.txt").read_bytes().splitlines() if x.startswith(b"{")]
        checks=[r for r in results if "check" in r]
        assert len(set(r["check"] for r in checks))==count
        assert results[-1]==dict(checks=count,mode=mode,passed=True)
        if mode=="replica":
            assert checks[-2]["codes"]==[200]*6 and checks[-1]["codes"]==[200,409]
            assert all(r["commits"]==1 for r in checks[-2:])
    assert load(replica/"gate-status.json")=={"exit":0}
    with (replica/"gate/results.csv").open() as f:
        cases=list(csv.DictReader(f))
    assert len(cases)==7 and all(c["test_passed"]=="true" for c in cases)
    assert sum(r["actual_mutation"]=="true" for r in cases)==1
    unit=(d/"unit.txt").read_text(encoding="utf8")
    assert "8 pass" in unit and "0 fail" in unit


def analyze(d):
    if not __debug__:
        raise RuntimeError("Enable assertions")
    checks(d)
    pins=load(d/"matrix/n1b0/inputs.json")
    for file in ["cluster.py","cluster.ts","DESIGN.md"]:
        assert hashlib.sha256((HERE/file).read_bytes()).hexdigest()==pins[file]
    for f in ("cart-release.ts","product-writer.ts"):
        path="apps/backend/src/services/"+f
        assert hashlib.sha256((HERE.parents[2]/path).read_bytes()).hexdigest()==pins[path]
    out={}
    for n in (1,3):
        blocks=[]
        for b in range(4):
            folder=d/"matrix"/f"n{n}b{b}"
            assert load(folder/"inputs.json")==pins
            blocks.append(read_arm(folder,n,b))
        out[str(n)]=topology(blocks)
    assert load(d/"model.json")==model.run()
    for name in ("fault2","fault3"):
        assert load(d/name/"inputs.json")==pins
    out["faults"]=[failover(d/name) for name in ("fault2","fault3")]
    out["envelope_checks"]=envelope.check()
    return json.loads(json.dumps(out))


if __name__=="__main__":
    d=Path(sys.argv[1]).resolve() if len(sys.argv)>1 and not sys.argv[1].startswith("--") else HERE/"evidence"
    result=analyze(d)
    if "--write" in sys.argv:
        with (d/"summary.json").open("x") as f:
            json.dump(result,f,indent=2)
    else:
        assert result==load(d/"summary.json")
    print(json.dumps(result,indent=2))
