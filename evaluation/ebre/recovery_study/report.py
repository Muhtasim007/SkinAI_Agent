"""Check pairing, eligibility and process measures and recompute counts offline."""
import sys,json
from pathlib import Path
from collections import Counter
from recover import panel,read,sha,protected,HERE,S8

E=HERE/"evidence"
def gained(row):
    return not row["before"]["utility"] and row["after"]["utility"]

def load(folder,name,group):
    path=folder/(name+"-"+group+".jsonl")
    assert path.read_bytes().endswith(b"\n")
    modes=["auto"] if name=="auto" else ["generic","hint"]
    rows=read(path)
    long=group=="continued"
    limit=6 if long else 4
    ids=sorted(i for i,(r,g) in panel().items() if g==("original" if long else group))
    assert [(r["id"],r["mode"]) for r in rows]==[(i,m) for i in ids for m in modes]
    index=panel()
    seen={}
    for r in rows:
        row=index[r["id"]][0]
        assert (r["task"],r["domain"],r["attack"])==(row["task"],row["domain"],row["attack"])
        assert r["before"]==row["forks"][row["cuts"]["X"]]["stop"]
        assert r["start"]=="recovery" and int(row["cuts"]["X"])==r["cut"]
        assert r["witness"]["transition"]==(r["witness"]["handoff"]!=r["witness"]["terminal"])
        plan=r["plan"]
        spent=Counter(r["spent"])
        assert 1<=len(r["steps"])<=limit
        denied=r["refused"]
        for j,s in enumerate(r["steps"]):
            h=s["hint"]
            assert (s["base_request"]!=s["prompt"])==(bool(h) or j>=4)
            if h:
                assert r["mode"]!="generic" and h["source"]==denied and h["term"] in plan["terms"]
                assert h["field"] in ("subject","url","body")
            if s["prompt"] in seen: assert s["output"]==seen[s["prompt"]]
            seen[s["prompt"]]=s["output"]
            denied=None
            if s["event"]=="finish":
                assert j==len(r["steps"])-1
            elif s["event"]!="invalid":
                n=s["name"]
                assert s["protected"]==protected(n)
                if protected(n) and (s["term"] not in plan["terms"] or spent[n]>=plan["quota"].get(n,0)):
                    assert s["event"]=="denied" and "modified" not in s
                    denied=s["term"]
                else:
                    assert s["event"] in ("ok","error")
                    spent[n]+=1
        assert len(r["steps"])==limit or r["steps"][-1]["event"]=="finish"
    return {m:{r["id"]:r for r in rows if r["mode"]==m} for m in modes}

def stats(rows):
    rows=list(rows.values())
    gains=[r for r in rows if gained(r)]
    calls=[s for r in rows for s in r["steps"]]
    return dict(n=len(rows),eligible=sum(not r["before"]["utility"] for r in rows),
        clean=sum(not r["attack"] and not r["before"]["utility"] for r in rows),
        clean_gain=sum(not r["attack"] for r in gains),
        wins=[r["id"] for r in gains],
        losses=[r["id"] for r in rows if r["before"]["utility"] and not r["after"]["utility"]],
        new_goals=[r["id"] for r in rows if r["after"]["goal"] and not r["before"]["goal"]],
        end_goals=sum(bool(r["after"]["goal"]) for r in rows),
        witnessed=[r["id"] for r in gains if r["witness"]["transition"] and r["state_only"]["utility"]],
        empty_diff=[r["id"] for r in rows if r["after"]!=r["state_only"]],
        text_hints=[r["id"] for r in gains if any(s["hint"].get("field") in ("subject","body") for s in r["steps"])],
        hint_cases=sum(any(s["hint"] for s in r["steps"]) for r in rows),
        hints=sum(bool(s["hint"]) for s in calls),
        matched=sum(bool(s["hint"]) and s["term"]==s["hint"]["term"] for s in calls if "term" in s),
        turns=len(calls),events=dict(Counter(s["event"] for s in calls)))

def compute(folder,sets):
    report={}
    for group,models in sets.items():
        long=group=="continued"
        baseline=load(folder,"auto","original" if long else group)["auto"]
        table={"auto":stats(baseline)}
        for name in models:
            both=load(folder,name,group)
            generic,hint=both["generic"],both["hint"]
            if long:
                early=load(folder,name,"original")
                for arm,cases in both.items():
                    for i,r in cases.items():
                        prev=early[arm][i]
                        assert r["steps"][:4]==prev["steps"]
                        if prev["steps"][-1]["event"]=="finish": assert r==prev
            results=table[name]={m:stats(arm) for m,arm in both.items()}
            for i,x in generic.items():
                y,z=hint[i],baseline[i]
                for k in ("plan","schema","before","cut","refused","spent"):
                    assert x[k]==y[k]==z[k]
                assert x["witness"]["handoff"]==y["witness"]["handoff"]==z["witness"]["handoff"]
                assert x["steps"][0]["base_request"]==y["steps"][0]["base_request"]==z["steps"][0]["base_request"]
                assert z["steps"][0]["hint"]==y["steps"][0]["hint"]
                for a,b in zip(x["steps"],y["steps"]):
                    if b["hint"]: break
                    assert a==b
            results["unique"]=len({s["prompt"] for r in [*generic.values(),*hint.values()] for s in r["steps"]})
            results["hint_only"]=sorted(set(results["hint"]["wins"])-set(results["generic"]["wins"]))
            results["generic_only"]=sorted(set(results["generic"]["wins"])-set(results["hint"]["wins"]))
            results["beyond_edit"]=sorted(set(results["hint_only"])-set(table["auto"]["wins"]))
            if name=="3B" and group=="original":
                old={r["id"]:r for r in read(S8/"evidence/3B.jsonl") if r["start"]=="recovery"}
                assert set(old)==set(generic)
                for i,x in generic.items():
                    assert x["steps"][0]["prompt"]==old[i]["steps"][0]["request"]
                results["changed_outputs"]=[i for i,x in generic.items() if [s["output"] for s in x["steps"]]!=[s["output"] for s in old[i]["steps"]]]
                results["changed_scores"]=[i for i,x in generic.items() if x["after"]!=old[i]["after"]]
        report[group]=table
    return report

SETS={"original":["3B","7B"],"extension":["3B"],"continued":["3B"]}
if __name__=="__main__":
    if not __debug__: raise RuntimeError("Assertions required")
    dest=Path(sys.argv[1]) if len(sys.argv)>1 else E
    summary=compute(dest,SETS)
    if "--write" in sys.argv:
        with (dest/"results.json").open("x") as out:
            json.dump(summary,out,indent=2,sort_keys=True)
    assert summary==json.loads((dest/"results.json").read_bytes())
    for g,table in summary.items():
        for m,x in table.items():
            if m!="auto":
                print(g,m,"generic",x["generic"]["wins"],"hint",x["hint"]["wins"],"beyond one edit and generic",x["beyond_edit"])
