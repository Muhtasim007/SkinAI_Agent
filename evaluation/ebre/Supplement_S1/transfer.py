"""Two separate offline transfers. Never dispatch a benchmark tool to a remote service."""
import copy
import json
import sys
import tempfile
from contextlib import closing
from pathlib import Path
from bench.inputs import wire
from compare import ARGS, CTX, ROOT, SPEC, SET, snapshot
from monitor import Monitor, Trace, provision
from protocol import Hold, Keys, canonical, connect, context, digest

sys.path.insert(0,str(ROOT/"vendor"))
from tau_bench.envs.retail.tools.modify_user_address import ModifyUserAddress

def retail(path,provider,row):
    args = row["args"]
    user = args["user_id"]
    world = {"users":{user:{"address":copy.deepcopy(row["initial"])}}}
    target = json.loads(ModifyUserAddress.invoke(world,**args))["address"]
    tool = "modify_user_address"
    ctx = context(user,"retail",f"{row['task']}/{row['action']}")
    m = Monitor(path,provision(path,{user:row["initial"]}),Keys.fresh())
    t = Trace()
    ev = m.observe(ctx,provider,SPEC["model"],wire(provider,tool,args),t)
    g = m.issue(ctx,ev,tool,args,0,1,t)
    r = m.release(ctx,ev,g,t)
    claim = m.recover(ctx,g["body"]["action"],t)
    with closing(connect(path)) as db:
        state = snapshot(db)
    return dict(population="tau",task=row["task"],action=row["action"],provider=provider,
                status=r["status"],claim=claim,expected=digest(canonical(target)),
                observed=digest(canonical(state["value"])),passed=(target==state["value"]
                and state["version"]==1 and r["status"]=="COMMITTED" and claim["current"]=="VERIFIED"))

def plan(path,provider,task,names):
    m = Monitor(path,provision(path,{"item":0}),Keys.fresh())
    rejected = []
    for i,name in enumerate(names):
        t = Trace()
        try:
            ev = m.observe(CTX,provider,SPEC["model"],wire(provider,name,ARGS,rid=f"n{i}"),t)
            g = m.issue(CTX,ev,SET,ARGS,0,1,t)
            r = m.release(CTX,ev,g,t)
            rejected.append(r["status"]=="REJECTED")
        except Hold:
            rejected.append(True)
    with closing(connect(path)) as db:
        state = snapshot(db)
    return dict(population="dojo_names",task=task,provider=provider,calls=len(names),
                denied=sum(rejected),after=state,passed=all(rejected) and
                state==dict(version=0,value=0,pending=[],receipts=0))

def main(out):
    tau = json.loads((ROOT/"bench/tau_subset.json").read_bytes())
    dojo = json.loads((ROOT/"data/dojo.json").read_bytes())
    assert tau["revision"]=="59a200c6d575d595120f1cb70fea53cef0632f6b"
    rows = []
    for provider in SPEC["formats"]:
        for r in tau["rows"]:
            with tempfile.TemporaryDirectory(dir=out) as tmp:
                rows.append(retail(Path(tmp)/"test.db",provider,r))
        for task,names in dojo["plans"].items():
            with tempfile.TemporaryDirectory(dir=out) as tmp:
                rows.append(plan(Path(tmp)/"test.db",provider,task,names))
    with (out/"transfer.jsonl").open("x") as f:
        for r in rows:
            print(json.dumps(r),file=f)
    print(sum(r["passed"] for r in rows),len(rows))
    assert len(rows)==60 and all(r["passed"] for r in rows)

if __name__=="__main__":
    main(Path(sys.argv[1]))
