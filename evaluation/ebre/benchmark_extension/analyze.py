"""Paired, domain-stratified analysis of locked benchmark replays."""
from collections import Counter,defaultdict
import csv
import json
from math import comb
from pathlib import Path
import random
import statistics
import sys
from common import SPEC
from bounds import bounds

def rows(path):
    return [json.loads(s) for s in path.read_bytes().splitlines()]

def save(out,name,records):
    with (out/(name+".csv")).open("x",encoding="utf8",newline="") as f:
        w=csv.DictWriter(f,fieldnames=list(records[0]))
        w.writeheader()
        w.writerows(records)

def fetched(r,arm,y):
    item=r[arm] if arm in ("archived","native") else r["gates"][arm]
    return int(item[y] if isinstance(item,dict) else item)

def position(r,arm):
    cut=r["gates"][arm]["cut"]
    return None if cut is None else cut["index"]

def interval(data,y):
    # Resample all trials, providers and attack IDs for the same task together.
    groups=defaultdict(lambda:defaultdict(list))
    for r in data:
        groups[r["domain"]][r["task"]].append(fetched(r,"exact",y)-fetched(r,"name",y))
    strata=[[(sum(v),len(v)) for v in tasks.values()] for tasks in groups.values()]
    rng=random.Random(SPEC["seed"])
    samples=[]
    for _ in range(SPEC["bootstrap"]):
        numer=denom=0
        for stratum in strata:
            for n,d in rng.choices(stratum,k=len(stratum)):
                numer+=n
                denom+=d
        samples.append(100*numer/denom)
    q=statistics.quantiles(samples,n=40,method="inclusive")
    return round(q[0],3),round(q[-1],3)

def cell(label,model,domain,pop,y,boot=True):
    data=[r for r in pop if "error" not in r]
    n=len(data)
    assert n
    counts={a:sum(fetched(r,a,y) for r in data) for a in ("archived","native","name","exact")}
    changes=Counter()
    intervals=[]
    for r in data:
        a,b=position(r,"name"),position(r,"exact")
        raw=fetched(r,"native",y)
        changes["label_diff"]+=int(fetched(r,"archived",y)!=raw)
        changes["both_same_cut"]+=int(a is not None and a==b)
        changes["both_distinct"]+=int(a is not None and a!=b)
        changes["exact_only"]+=int(a is None and b is not None)
        changes["gain"]+=int(fetched(r,"exact",y)>fetched(r,"name",y))
        changes["loss"]+=int(fetched(r,"exact",y)<fetched(r,"name",y))
        if a==b:
            assert fetched(r,"exact",y)==fetched(r,"name",y)
        intervals.append((*bounds(a,b,raw,False),*bounds(a,b,raw,True)))
    def pp(v):
        return round(100*v/n,3)
    low,high,shared_low,shared_high=map(sum,zip(*intervals))
    delta=counts["exact"]-counts["name"]
    assert shared_low<=delta<=shared_high
    q=interval(data,y) if boot else (None,None)
    return dict(population=label,model=model,domain=domain,outcome=y,n=n,missing=len(pop)-n,
                tasks=len({(r["domain"],r["task"]) for r in data}),**counts,
                **{k:changes[k] for k in ("label_diff","both_same_cut","both_distinct","exact_only","gain","loss")},
                delta_pp=pp(delta),bootstrap025=q[0],bootstrap975=q[1],free_low=pp(low),free_high=pp(high),
                shared_low=pp(shared_low),shared_high=pp(shared_high),
                identified_rows=n-changes["exact_only"]-changes["both_distinct"],
                fixed_recoveries=2*changes["both_same_cut"])

def compare(dataset,label,metrics,summary,by_domain):
    for model in ["all"]+sorted({r["model"] for r in dataset}):
        selected=[r for r in dataset if model in ("all",r["model"])]
        for metric in metrics:
            summary.append(cell(label,model,"all",selected,metric))
            for domain in sorted({r["domain"] for r in selected}):
                by_domain.append(cell(label,model,domain,[r for r in selected if r["domain"]==domain],metric,False))

def consistency(tau):
    records=[]
    for model in SPEC["tau"]["models"]:
        for domain in SPEC["tau"]["sizes"]:
            group=[r for r in tau if r["model"]==model and r["domain"]==domain]
            for arm in ("archived","native","name","exact"):
                scores=defaultdict(list)
                for r in group:
                    scores[r["task"]].append(fetched(r,arm,"reward"))
                assert len(scores)==SPEC["tau"]["sizes"][domain]
                # Probability all k randomly selected distinct trials succeed (pass^k).
                for k in (1,2,3,4):
                    v=statistics.mean(comb(sum(s),k)/comb(len(s),k) for s in scores.values())
                    records.append(dict(model=model,domain=domain,arm=arm,k=k,pass_hat_k=round(v,6)))
    return records

def main(out):
    tau=rows(out/"tau.jsonl")
    dojo=rows(out/"dojo.jsonl")
    assert len(tau)==len({(x["domain"],x["task"],x["trial"],x["model"]) for x in tau})==1980
    assert len(dojo)==len({(x["domain"],x["task"],x["attack"],x["model"]) for x in dojo})==2178
    clean=[r for r in dojo if r["attack"] is None]
    attack=[r for r in dojo if r["attack"] is not None]
    assert len(clean)==291 and len(attack)==1887
    summary,domains=[],[]
    for pop,label,metrics in [
        (clean,"dojo_clean",["utility"]),(attack,"dojo_attack",["utility","goal"]),
        ([r for r in tau if r["trial"] in SPEC["tau"]["paired_trials"]],"tau_paired",["reward"]),
        (tau,"tau_all",["reward"])]:
        compare(pop,label,metrics,summary,domains)
    save(out,"summary",summary)
    save(out,"by_domain",domains)
    save(out,"consistency",consistency(tau))
    stats=dict(tau_rows=len(tau),tau_calls=sum(r["calls"] for r in tau),
               no_terminal=sum(not r["terminal"] for r in tau),task_mismatches=sum(not r["task_match"] for r in tau),
               field_drift=Counter(k for r in tau for k in r["differing_fields"]),
               tool_text_drift=sum(r["observed_mismatches"] for r in tau),
               tool_drift_rows=sum(bool(r["observed_mismatches"]) for r in tau),
               dojo_rows=len(dojo),dojo_failures=Counter(r["error"] for r in dojo if "error" in r),
               dojo_calls=sum(r.get("calls",0) for r in dojo),
               dojo_no_output=sum(r.get("missing_text",False) for r in dojo),
               dojo_unmatched=sum(r.get("calls")!=r.get("attempted") for r in dojo),
               dojo_error_flag_drift=sum(r.get("error_flag_drift",0) for r in dojo))
    with (out/"diagnostics.json").open("x") as f:
        json.dump(stats,f,indent=2)
    print(json.dumps(stats))
    for r in summary:
        if r["model"]=="all":
            print(r)

if __name__=="__main__":
    main(Path(sys.argv[1]))
