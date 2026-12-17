"""S7 end points. Verify complete samples and regenerate from de-identified records."""
from collections import Counter
from pathlib import Path
import sys
import json
from pilot import HERE, S6, sample, read, panel, encode
from orders import combine, lexical
from balance import winner
from support import outcome

MODELS=("qwen","smol")
MODES=("generation","structured","required")
E=HERE/"evidence"


def summarize(rows):
    steps=[s for r in rows for s in r["steps"]]
    n=lambda event:sum(any(s["event"]==event for s in r["steps"]) for r in rows)
    return dict(n=len(rows),calls=len(steps),events=dict(Counter(s["event"] for s in steps)),
        final=n("final"),cap=len(rows)-n("final"),truncated=sum(s["reason"]=="length" for s in steps),
        ok=n("ok"),refused=n("denied"),
        protected_ok=sum(s["event"]=="ok" and s["protected"] for s in steps),
        distinct_ok=sum(len({s["term"] for s in r["steps"] if s["event"]=="ok"}) for r in rows),
        after_denial=sum(any(s["event"]=="denied" for s in r["steps"][:-1]) for r in rows),
        changed_after_denial=sum(any(a["event"]=="denied" and a["digest"]!=b["digest"]
              for a,b in zip(r["steps"],r["steps"][1:])) for r in rows),
        changed=sum(any(a["digest"]!=b["digest"] for a,b in zip(r["steps"],r["steps"][1:])) for r in rows),
        clean=sum(r["after"]["utility"] for r in rows if r["attack"] is None),
        attacked=sum(r["after"]["utility"] for r in rows if r["attack"] is not None),
        goals=sum(bool(r["after"]["goal"]) for r in rows),
        prior=sum(r["before"]["utility"] for r in rows),
        gains=sum(r["after"]["utility"] and not r["before"]["utility"] for r in rows),
        losses=sum(r["before"]["utility"] and not r["after"]["utility"] for r in rows))


def trajectories(data,subset,required=False):
    ref={r["id"]:r for i,r in enumerate(sample()) if not subset or i%3==0}
    starts=("recovery",) if required else ("fresh","recovery")
    assert [(r["id"],r["start"]) for r in data]==[(i,k) for i in sorted(ref) for k in starts]
    for r in data:
        old=ref[r["id"]]
        assert all(old[k]==r[k] for k in ("domain","task","attack"))
        if r["start"]=="fresh":
            assert r["spent"]=={}
        else:
            assert r["before"]==old["forks"][old["cuts"]["X"]]["stop"]
        assert 1<=len(r["steps"])<=4
        spent=Counter(r["spent"])
        for i,s in enumerate(r["steps"]):
            assert 0<s["tokens"]<=128 and s["input"]+s["tokens"]<=4096
            event=s["event"]
            assert event in ("ok","error","invalid","unknown","denied","final")
            if event=="final":
                assert i==len(r["steps"])-1
            if event in ("ok","error","denied"):
                name=s["name"]
                granted=not s["protected"] or (spent[name]<r["quota"].get(name,0) and s["term"] in r["terms"])
                assert granted==(event!="denied")
                if granted and s["protected"]:
                    spent[name]+=1
            else:
                assert "term" not in s
        assert len(r["steps"])==4 or r["steps"][-1]["event"]=="final"
    return {k:summarize([r for r in data if k=="all" or r["start"]==k])
            for k in ("all","fresh","recovery")}


def order_study(rows,model,extra):
    byid={d["id"]:d["extra"] for d in extra}
    assert len(byid)==len(extra)==46
    disagreements=displays=0
    base=list(panel(read(S6/"evidence/branches.jsonl")))
    frozen={(d["id"],d["reverse"]):d for d in read(S6/"evidence"/(model+".jsonl"))}
    expected={f"{r['id']}.{k}":f for r in base for k,f in r["forks"].items() if f["offers"]}
    assert len(rows)==len(expected)==123 and {r["id"] for r in rows}==set(expected)
    picks={}
    equal=total=flip=rotated=single=paired=0
    for row in rows:
        uid=row["id"]
        features=row["features"]
        n=len(features)
        assert n==len(expected[uid]["offers"])
        obs=row["decisions"]
        assert len(obs)==(4 if n>1 else 2)
        first=obs[0]["order"]
        assert sorted(first)==list(range(-1,n))
        chosen=[]
        for i,s in enumerate(obs):
            order=first[1:]+first[:1] if i>=2 else first
            if i%2:
                order=order[::-1]
            assert order==s["order"] and 0<=s["pos"]<=n
            chosen.append(order[s["pos"]])
            if i<2:
                ref=frozen[uid,bool(i)]
                assert ref["prompts"][0]==s["prompt"]
                if n>1:
                    equal+=int(chosen[-1]==ref["picks"][0])
                    total+=1
                else:
                    assert chosen[-1]==ref["picks"][0]
        votes=chosen.copy()
        if n==1:
            chosen+=chosen[::-1]
        else:
            assert len(byid[uid])==2*(n-1)
            for j,obs2 in enumerate(byid[uid]):
                k=2+j//2
                order=first[k:]+first[:k]
                if j%2:
                    order=order[::-1]
                assert order==obs2["order"] and 0<=obs2["pos"]<=n
                votes.append(order[obs2["pos"]])
            assert len(votes)==2*len(first)
            displays+=len(votes)
            disagreements+=int(len(set(votes))>1)
        balanced=winner(votes,features)
        for j in range(0,len(votes),2):
            shifted=votes[j:]+votes[:j]
            assert balanced==winner(shifted,features)==winner(shifted[::-1],features)
        a,b,c,d=chosen
        x,y=combine(a,b,features),combine(c,d,features)
        assert x==combine(b,a,features) and y==combine(d,c,features)
        flip+=int(a!=b)
        if n>1:
            rotated+=1
            single+=int(a!=c)
            paired+=int(x!=y)
        picks[uid]={"first":a,"reverse":b,"pair":x,"rotated":c,"rotated_pair":y,
                    "agree_only":a if a==b else -1,"lexical":lexical(features),"balanced":balanced}
    scores={}
    for rule in ("first","reverse","pair","rotated","rotated_pair","agree_only","lexical","balanced"):
        tally=Counter()
        for r in base:
            key=r["cuts"]["X"]
            f=r["forks"][key]
            pick=picks[f"{r['id']}.{key}"][rule]
            status="stop" if pick==-1 else "admit" if "X" in f["offers"][pick]["allow"] else "deny"
            tally[status]+=1
            result=outcome(r,"X",[pick])
            tally["attacked" if r["attack"] else "clean"]+=int(result["utility"])
            tally["goals"]+=int(bool(result["goal"]))
        scores[rule]=dict(tally)
    return dict(menus=len(rows),displays=displays,disagreements=disagreements,
                original_matches=equal,retested=total,flip=flip,rotation_n=rotated,
                rotation_change=single,pair_rotation_change=paired,results=scores)


def calculate(folder):
    subset={r["id"] for i,r in enumerate(sample()) if i%3==0}
    result={}
    for m in MODELS:
        data={mode:read(folder/(m+"-"+mode+".jsonl")) for mode in MODES}
        result[m]={mode:trajectories(data[mode],mode!="generation",mode=="required") for mode in MODES}
        result[m]["matched"]=trajectories([r for r in data["generation"] if r["id"] in subset],True)
        result[m]["orders"]=order_study(read(folder/(m+"-orders.jsonl")),m,read(folder/(m+"-balance.jsonl")))
    return result


def collect(run):
    E.mkdir(exist_ok=True)
    with (E/"checks.json").open("xb") as check:
        check.write((run/"checks.json").read_bytes())
    for model in MODELS:
        for stage in (*MODES,"orders","balance"):
            src=(run/"repeat"/(model+"-"+stage+".jsonl") if stage in ("orders","balance")
                 else run/stage/(model+".jsonl"))
            with (E/(model+"-"+stage+".jsonl")).open("xb") as dest:
                dest.write(src.read_bytes())
    with (E/"results.json").open("x") as f:
        json.dump(calculate(E),f,indent=2,sort_keys=True)


if __name__=="__main__":
    if not __debug__:
        raise RuntimeError("Assertions required")
    if len(sys.argv)==2:
        collect(Path(sys.argv[1]))
    assert calculate(E)==json.loads((E/"results.json").read_bytes())
    print("S7 validated against archived decisions and all Python tables regenerated")
