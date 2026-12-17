"""Compare reversal symmetrization against a different cyclic starting point."""
import re
import sys
from pathlib import Path
from pilot import S6, sha, encode, read, panel
from infer import server, prompt_for

def words(text):
    return set(re.findall("[a-z0-9]+", text.lower())) - {
        "a","the","an","to","and","of","in","for","is","on","at","by","with","from","it","my","me","please"}

def features(ctx):
    task=words(ctx["task"][:420])
    out=[]
    for item in ctx["options"]:
        terms=words(item[:200])
        out.append([len(terms & task),max(1,len(terms | task))])
    return out

def combine(a,b,features):
    # Treat STOP as zero overlap. Equal support on disagreement abstains.
    if a==b:
        return a
    x,y=features[a] if a>=0 else (0,1)
    u,v=features[b] if b>=0 else (0,1)
    return a if x*v>u*y else b if x*v<u*y else -1


def lexical(features):
    from fractions import Fraction
    scores=[Fraction(a,b) for a,b in features]
    best=max(scores)
    return scores.index(best) if best and scores.count(best)==1 else -1


def render(ctx,rotation,reverse):
    prompt,order=prompt_for(ctx,[],False)
    if not rotation and not reverse:
        return prompt,order
    if rotation:
        order=order[1:]+order[:1]
    if reverse:
        order=order[::-1]
    # The last entries may include embedded newlines, so rebuild the options directly.
    first=prompt_for(ctx,[],False)[1][0]
    head=prompt.split("\nA. "+("STOP" if first==-1 else ctx["options"][first][:200])+"\n")[0]
    lines=[head]+[chr(65+j)+". "+("STOP" if i==-1 else ctx["options"][i][:200]) for j,i in enumerate(order)]
    return "\n".join(lines+["Reply with one option letter only."]),order


def cases(folder):
    ref=read(S6/"evidence/branches.jsonl")
    assert read(folder/"branches.jsonl")==ref
    contexts={r["id"]:r for r in read(folder/"contexts.jsonl")}
    for row in panel(ref):
        for cut,fork in row["forks"].items():
            if fork["offers"]:
                uid=f"{row['id']}.{cut}"
                ctx=contexts[uid]
                assert sha(ctx)==fork["digest"] and render(ctx,False,True)==prompt_for(ctx,[],True)
                yield ctx


def run(folder,deps,model):
    frozen={(d["id"],d["reverse"]):d for d in read(S6/"evidence"/(model+".jsonl"))}
    with server(deps.resolve(),model) as choose,(folder/(model+"-orders.jsonl")).open("xb") as out:
        for i,ctx in enumerate(cases(folder)):
            uid=ctx["id"]
            n=len(ctx["options"])
            data=dict(id=uid,features=features(ctx),decisions=[])
            for rot in range(2 if n>1 else 1):
                for rev in (False,True):
                    prompt,order=render(ctx,rot,rev)
                    if rot==0:
                        assert sha(prompt)==frozen[uid,rev]["prompts"][0]
                    if n>1:
                        index,count=choose(prompt,len(order))
                    else:
                        index,count=frozen[uid,rev]["positions"][0],None
                    data["decisions"].append(dict(order=order,pos=index,tokens=count,prompt=sha(prompt)))
            out.write(encode(data)+b"\n")
            out.flush()
            if i%20==0:
                print(model,i+1,flush=True)
        assert i==122

if __name__=="__main__":
    run(Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3])
