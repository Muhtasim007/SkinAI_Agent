"""Complete every cyclic shift and its reverse, reusing the measured displays."""
from pathlib import Path
import sys
from fractions import Fraction
from collections import Counter
from pilot import read, encode, sha
from orders import cases, render, server


def winner(votes,features):
    counts=Counter(votes)
    def score(i):
        return counts[i], Fraction(*features[i]) if i>=0 else Fraction(0)
    top=max(map(score,counts))
    best=[i for i in counts if score(i)==top]
    return best[0] if len(best)==1 else -1

def shifted(ctx,k,reverse):
    header,initial=render(ctx,False,False)
    suffix="\n".join(chr(65+j)+". "+("STOP" if i==-1 else ctx["options"][i][:200])
                     for j,i in enumerate(initial))+"\nReply with one option letter only."
    assert header.endswith(suffix)
    order=initial[k:]+initial[:k]
    if reverse:
        order=order[::-1]
    items="\n".join(chr(65+j)+". "+("STOP" if i==-1 else ctx["options"][i][:200])
                    for j,i in enumerate(order))
    return header[:-len(suffix)]+items+"\nReply with one option letter only.",order


def run(folder,deps,model):
    base=read(folder/(model+"-orders.jsonl"))
    with server(deps.resolve(),model) as choose,(folder/(model+"-balance.jsonl")).open("xb") as dest:
        for j,(ctx,obs) in enumerate(zip(cases(folder),base,strict=True)):
            assert obs["id"]==ctx["id"]
            size=len(ctx["options"])+1
            if size==2:
                continue
            extra=[]
            for k in range(size):
                for reverse in (False,True):
                    prompt,order=shifted(ctx,k,reverse)
                    if k<2:
                        earlier=obs["decisions"][2*k+int(reverse)]
                        assert sha(prompt)==earlier["prompt"] and order==earlier["order"]
                        continue
                    index,tokens=choose(prompt,size)
                    extra.append(dict(prompt=sha(prompt),order=order,pos=index,tokens=tokens))
            dest.write(encode(dict(id=ctx["id"],extra=extra))+b"\n")
            dest.flush()
        assert j==122
        print("finished",model)

if __name__=="__main__":
    run(Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3])
