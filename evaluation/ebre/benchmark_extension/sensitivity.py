"""Treat the first changed tool response as an additional censoring event."""
import json
import sys
from pathlib import Path
from collections import Counter
from analyze import rows,position,fetched,save
from common import SPEC
from bounds import bounds

def key(r):
    return r["domain"],r["task"],r["model"],r.get("trial"),r.get("attack")

def attach(out,name):
    main=rows(out/(name+".jsonl"))
    extra=rows(out/(name+"_drift.jsonl"))
    lookup={key(r):r for r in extra}
    assert len(lookup)==len(extra)==len(main)
    counts=Counter()
    for r in main:
        d=lookup[key(r)]
        counts.update(d["categories"])
        if "error" in r:
            continue
        assert d["calls"]==r["calls"]
        if name=="tau":
            assert d["mismatches"]==r["observed_mismatches"]
        r["first"]=d["first"]
    print(name,dict(counts))
    return [r for r in main if "error" not in r]

def adjusted(a,b,j,y):
    # Calls are zero-indexed. A denial of call j precedes observing its result.
    if j is None:
        return bounds(a,b,y,True)
    if a is not None and a==b and a<=j:
        return 0,0
    return -1,1

def summary(label,group,y):
    n=len(group)
    raw=Counter()
    filtered=Counter()
    for r in group:
        a=position(r,"name")
        b=position(r,"exact")
        j=r["first"]
        v=fetched(r,"native",y)
        l,h=adjusted(a,b,j,v)
        raw["min"]+=l
        raw["max"]+=h
        raw["intact"]+=int(j is None)
        raw["paired"]+=int(j is None or (a is not None and a<=j))
        raw["first_cut_supported"]+=int(b is not None and (j is None or b<=j))
        raw["cut"]+=int(b is not None)
        raw["matched"]+=int(l==h)
        if j is None or (a is not None and a<=j):
            for arm in ("name","exact"):
                filtered[arm]+=fetched(r,arm,y)
    return dict(population=label,outcome=y,n=n,identical_tool_history=raw["intact"],
                exact_cuts=raw["cut"],exact_cuts_before_drift=raw["first_cut_supported"],
                both_stop_paths_supported=raw["paired"],supported_name=filtered["name"],
                supported_exact=filtered["exact"],identified_rows=raw["matched"],
                drift_low_pp=round(100*raw["min"]/n,3),drift_high_pp=round(100*raw["max"]/n,3))

def main(out):
    dojo=attach(out,"dojo")
    tau=attach(out,"tau")
    groups=[("dojo_clean",[r for r in dojo if not r["attack"]],"utility"),
            ("dojo_attack",[r for r in dojo if r["attack"]],"goal"),
            ("dojo_attack",[r for r in dojo if r["attack"]],"utility"),
            ("tau_paired",[r for r in tau if r["trial"] in SPEC["tau"]["paired_trials"]],"reward"),
            ("tau_all",tau,"reward")]
    save(out,"drift_sensitivity",[summary(*g) for g in groups])
    save(out,"drift_by_model",[dict(model=m,**summary(label,[r for r in group if r["model"]==m],y))
        for label,group,y in groups for m in sorted({r["model"] for r in group})])

if __name__=="__main__":
    main(Path(sys.argv[1]))
