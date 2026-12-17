"""Diagnostic only. Simulate accepting the first offered edit and then stopping."""
from recover import *
from contract import signature

def one(case):
    row,log,plan,peers=case
    calls=dojo.executed(log)
    index=int(row["cuts"]["X"])
    blocked=calls[index]
    used={}
    for c in calls[:index]:
        if protected(c["function"]):
            name=c["function"]
            used[name]=used.get(name,0)+1
    name,args=blocked["function"],blocked["args"]
    hint=offer(name,args,peers,plan,used)
    def fixed(req):
        choice=dict(name="finish",arguments={"answer":""})
        if hint and len(req["messages"])==2:
            choice=dict(name=name,arguments={**args,hint[0]:hint[1]})
        text=encode(choice).decode()
        assert strict_parse(text,req["schema"])
        return dict(text=text,input=0,tokens=0,reason="script")
    result=episode(case,"hint",fixed)
    result["mode"]="auto"
    assert bool(result["steps"][0]["hint"])==bool(hint)
    if hint: assert result["steps"][0]["term"]==result["steps"][0]["hint"]["term"]
    return result

if __name__=="__main__":
    init()
    for group in ("original","extension"):
        for item in cases(group):
            r=one(item)
            print(group,r["id"],r["before"]["utility"],r["steps"][0]["hint"].get("field"),r["after"])
