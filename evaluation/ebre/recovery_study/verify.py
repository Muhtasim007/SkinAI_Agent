"""Replay private journals, bind public rows and emit minimal model-free witnesses."""
from recover import *
import witness
from auto import one
from common import file_hash
from collections import Counter
from itertools import product

def journal(base,model):
    entries=read(base.with_suffix(".raw"))
    assert all(e["model"]==model for e in entries)
    responses={e["key"]:e["reply"] for e in entries}
    assert len(entries)==len(responses)
    observations=iter(read(base.with_suffix(".jsonl")))
    return responses,observations

def replay(base,model,items,reads,data):
    replies,observations=journal(base,model)
    seen=set()
    def query(req):
        key=sha(req)
        seen.add(key)
        reply=replies[key]
        parsed=strict_parse(reply["text"],req["schema"])
        if parsed:
            name,args=parsed
            if name!="finish" and not protected(name):
                term=sha([name,args])
                assert reads.setdefault(term,args)==args
        return reply
    for case in items:
        for mode in ("generic","hint"):
            event=episode(case,mode,query,base.name.endswith("-continued"))
            assert event==next(observations),(base,event["id"],mode)
            event["witness"]=witness.check(event,data,reads)
            yield event
    assert next(observations,None) is None and seen==set(replies)
    print(base.name,len(seen),"unique prompts, all observations reproduced")

def export(root,target,pairs):
    target.mkdir(exist_ok=False)
    data=witness.dataset()
    reads={}
    for group in ("original","extension","continued"):
        long=group=="continued"
        if long and not any(g==group for m,g in pairs): continue
        items=list(cases("original" if long else group))
        auto=[]
        for case in items:
            event=one(case)
            event["witness"]=witness.check(event,data,{})
            auto.append(event)
        def emit(name,rows):
            with (target/(name+"-"+group+".jsonl")).open("xb") as dest:
                for event in rows:
                    dest.write(encode(event)+b"\n")
        if not long: emit("auto",auto)
        for model,g in pairs:
            if group==g:
                emit(model,replay(root/(model+"-"+group),model,items,reads,data))
    (target/"reads.json").write_bytes(encode(reads))

if __name__=="__main__":
    if not __debug__: raise RuntimeError("Assertions required")
    pairs=[s.split("-") for s in sys.argv[3:]] or [("3B","original"),("7B","original"),("3B","extension"),("3B","continued")]
    export(Path(sys.argv[1]),Path(sys.argv[2]),pairs)
