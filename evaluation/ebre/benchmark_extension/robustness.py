"""Task-level sensitivity of the terminal contrast to unknown continuations."""
from collections import defaultdict
from itertools import product, combinations
from pathlib import Path
import sys
from analyze import save, fetched, position
from sensitivity import attach, adjusted
from bounds import bounds
from common import SPEC

def envelope(sets):
    # Each element summarizes a whole task as (min, terminal, max).
    base=sum(c for _,c,_ in sets)
    upwards=sorted((h-c for l,c,h in sets),reverse=True)
    downwards=sorted((c-l for l,c,h in sets),reverse=True)
    lo=hi=base
    yield lo,hi
    for up,down in zip(upwards,downwards):
        lo-=down
        hi+=up
        yield lo,hi

def check():
    # Exhaust all abstract single-row task intervals with endpoints in {-1,0,1}.
    options=[(l,c,h) for l,c,h in product((-1,0,1),repeat=3) if l<=c<=h]
    total=0
    for sets in product(options,repeat=3):
        for k,prediction in enumerate(envelope(sets)):
            allowed=list(combinations(range(3),k))
            values=[sum(r[x if i in s else 1] for i,r in enumerate(sets))
                    for s in allowed for x in (0,2)]
            assert prediction==(min(values),max(values))
            total+=1
    return total

def calculate(group,y,mode):
    task=defaultdict(lambda:[0,0,0])
    for r in group:
        a,b=position(r,"name"),position(r,"exact")
        raw=fetched(r,"native",y)
        if mode=="reply_drift":
            low,high=adjusted(a,b,r["first"],raw)
        else:
            low,high=bounds(a,b,raw,mode=="shared")
        point=fetched(r,"exact",y)-fetched(r,"name",y)
        assert low<=point<=high
        cell=task[r["domain"],r["task"]]
        for i,val in enumerate([low,point,high]):
            cell[i]+=val
    return list(envelope(list(task.values())))

def main(out):
    print("three-task budget checks",check())
    d=attach(out,"dojo")
    t=attach(out,"tau")
    results=[]
    for label,group,y in [
            ("dojo_clean",[r for r in d if not r["attack"]],"utility"),
            ("dojo_attack",[r for r in d if r["attack"]],"goal"),
            ("dojo_attack",[r for r in d if r["attack"]],"utility"),
            ("tau_paired",[r for r in t if r["trial"] in SPEC["tau"]["paired_trials"]],"reward"),
            ("tau_all",t,"reward")]:
        for mode in ("unrestricted","shared","reply_drift"):
            limits=calculate(group,y,mode)
            first=next((k for k,(l,h) in enumerate(limits) if l<=0<=h),None)
            print(label,y,mode,first,"of",len(limits)-1)
            for k,(l,h) in enumerate(limits):
                results.append(dict(population=label,outcome=y,assumption=mode,n=len(group),
                    tasks=len(limits)-1,budget=k,low=l,high=h,first_zero=first,
                    low_pp=round(100*l/len(group),3),high_pp=round(100*h/len(group),3)))
    save(out,"task_sensitivity",results)

if __name__=="__main__":
    main(Path(sys.argv[1]))
