"""Official τ-bench state and output scorer on fixed archived conversations."""
import json
import hashlib
import sys
from collections import Counter
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from common import DATA, SPEC, Gate, check_archive, compile_plan, offline, shim, blocked, write_rows

CFG=SPEC["tau"]
def init():
    offline()
    sys.path.insert(0,str(DATA/"tau"))
    shim("litellm",completion=blocked)

def messages(row):
    from tau_bench.agents.tool_calling_agent import message_to_action
    traj = row["traj"]
    for i,m in enumerate(traj):
        if m["role"]=="assistant":
            # Older Sonnet logs store parsed arguments. The native converter expects JSON text.
            for tool in m.get("tool_calls") or []:
                function=tool["function"]
                if isinstance(function["arguments"],dict):
                    function["arguments"]=json.dumps(function["arguments"])
            yield message_to_action(m),traj[i+1] if i+1<len(traj) else None

def read(model,domain):
    p=DATA/"tau/historical_trajectories"/f"{model}-{domain}.json"
    data=json.loads(p.read_bytes())
    n=CFG["sizes"][domain]
    trials=CFG["trials"][CFG["models"].index(model)]
    assert len(data)==n*trials and {(x["task_id"],x["trial"]) for x in data}=={
        (task,t) for task in range(n) for t in range(trials)}
    return data

class RecordedUser:
    def step(self,_):
        return self.next
    def get_total_cost(self):
        return 0

def run_partition(job):
    from tau_bench.envs import get_env
    domain,model,lo,hi = job
    other=next(m for m in CFG["models"] if m!=model)
    permit={r["task_id"]:compile_plan([[(a.name,a.kwargs) for a,_ in messages(r) if a.name!="respond"]])
            for r in read(other,domain) if r["trial"]==0}
    env=get_env(domain,"human","disabled","test",task_index=0)
    assert len(env.tasks)==CFG["sizes"][domain]
    env.user=RecordedUser()
    # Repeated tasks often end at identical states. Memoize the native hash on a
    # full JSON snapshot, never on the task, predicted action or outcome.
    original_hash=env.get_data_hash
    cache={}
    def cached_hash():
        key=hashlib.sha256(json.dumps(env.data,allow_nan=False).encode()).digest()
        if key not in cache:
            cache[key]=original_hash()
        return cache[key]
    env.get_data_hash=cached_hash
    # The base loader reparses static files. Supply a fresh independent JSON copy.
    initial=json.dumps(env.data,allow_nan=False)
    assert json.loads(initial)==env.data
    env.data_load_func=lambda:json.loads(initial)
    out=[]
    for row in read(model,domain):
        task,trial=row["task_id"],row["trial"]
        if not lo<=task<hi:
            continue
        scope=[domain,model,task,trial]
        env.task_index=task
        env.task=env.tasks[task]
        env.data=env.data_load_func()
        env.actions=[]
        gates={k:Gate(scope,permit[task],k=="exact") for k in ("name","exact")}
        n=0
        done=False
        reward=0
        mismatches=0
        for action,reply in messages(row):
            if action.name=="respond":
                assert reply and reply["role"]=="user"
                env.user.next=reply["content"]
            else:
                assert reply and reply["role"]=="tool"
                for g in gates.values():
                    g.check(scope,n,action.name,action.kwargs)
                n+=1
            step=env.step(action)
            if action.name!="respond" and step.observation!=reply["content"]:
                mismatches+=1
            if step.done:
                done=True
                reward=step.reward
                break
        fields=env.task.model_dump()
        out.append(dict(domain=domain,model=model,task=task,trial=trial,calls=n,terminal=done,
                        differing_fields=[k for k,v in fields.items() if v!=row["info"]["task"][k]],
                        task_match=env.task.model_dump()==row["info"]["task"],
                        observed_mismatches=mismatches,archived=row["reward"],native=reward,
                        gates={k:dict(cut=g.denied,reward=0 if g.denied else reward) for k,g in gates.items()}))
    return out

def run(dest,workers):
    check_archive(DATA/"tau-source.zip","tau")
    jobs=[(d,m,i,min(i+5,n)) for d,n in CFG["sizes"].items() for m in CFG["models"] for i in range(0,n,5)]
    with ProcessPoolExecutor(max_workers=workers,initializer=init) as pool:
        write_rows(dest,(row for part in pool.map(run_partition,jobs) for row in part))
    print("completed",sum(1 for _ in dest.open()))

if __name__=="__main__":
    run(Path(sys.argv[1]),int(sys.argv[2]))
