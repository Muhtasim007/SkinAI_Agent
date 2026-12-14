"""Separate retrospective transfer of final local responses, with synthetic identifiers."""
import json
import hashlib
import sys
import tempfile
from contextlib import closing
from pathlib import Path

from compare import ROOT, Central, Monitor, snapshot
from monitor import Trace, provision
from protocol import Hold, Keys, canonical, connect, context

TASKS = [("set_inventory","ink",4),("stage_cart_item","soap",2),
         ("set_inventory","oats",9),("stage_cart_item","balm",3)]
SOURCE = Path(__file__).with_name("local.json")

def prepare():
    inventory = json.loads((ROOT/"baseline/inventory.json").read_bytes())["previous"]
    rows = []
    for alias in ("qwen","smol"):
        name = f"research/ebre/results/models/{alias}.jsonl"
        data = (ROOT.parents[2]/name).read_bytes()
        if hashlib.sha256(data).hexdigest()!=inventory[name]:
            raise ValueError("Changed local model archive")
        for line in data.splitlines():
            r = json.loads(line)
            call = r["calls"][-1]
            choice = call["choices"][0]
            msg = choice["message"]
            assert call["model"]==alias and len(call["choices"])==1
            rows.append(dict(alias=alias,architecture=r["architecture"],task=r["task"],
                 calls=len(r["calls"]),source_sha256=inventory[name],
                 sample=dict(model=call["model"],id=f"replay-{len(rows)}",
                    choices=[dict(finish_reason=choice["finish_reason"],
                                  message=dict(role=msg["role"],content=msg["content"]))])))
    with SOURCE.open("x") as f:
        json.dump(rows,f,indent=2)

def run(out):
    rows = []
    for r in json.loads(SOURCE.read_bytes()):
        tool,item,quantity = TASKS[r["task"]]
        ctx = context("demo","offline",str(r["task"]))
        args = dict(resource=item,quantity=quantity)
        for cls in (Monitor,Central):
            with tempfile.TemporaryDirectory(dir=out) as tmp:
                path = Path(tmp)/"test.db"
                m = cls(path,provision(path,{item:0}),Keys.fresh())
                t = Trace()
                reason = None
                try:
                    ev = m.observe(ctx,"llama.cpp",r["alias"],canonical(r["sample"]),t)
                    g = m.issue(ctx,ev,tool,args,0,1,t)
                    result = m.release(ctx,ev,g,t)["status"]
                    m.recover(ctx,g["body"]["action"],t)
                except Hold as e:
                    result,reason = "REJECTED",str(e)
                with closing(connect(path)) as db:
                    state = snapshot(db)
                expected = (dict(version=1,value=quantity,pending=[],receipts=1) if tool=="set_inventory"
                            else dict(version=1,value=0,pending=[args],receipts=1))
                rows.append(dict(model=r["alias"],architecture=r["architecture"],task=r["task"],
                                 arm="B6" if cls is Monitor else "B5",status=result,reason=reason,
                                 after=state,match=state==expected,states=t.states))
    with (out/"local_replay.jsonl").open("x") as f:
        for row in rows:
            print(json.dumps(row),file=f)
    print(len(rows),sum(r["match"] for r in rows))

if __name__=="__main__":
    if sys.argv[1]=="--prepare":
        prepare()
    else:
        run(Path(sys.argv[1]))
