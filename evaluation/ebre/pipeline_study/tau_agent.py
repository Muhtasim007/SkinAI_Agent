"""Re-execute archived conversations through the original ToolCallingAgent.solve."""
from collections import Counter
from copy import deepcopy
from hashlib import sha256
import json
from pathlib import Path
import sys
from types import SimpleNamespace
from unittest.mock import patch

HERE = Path(__file__).resolve().parent
BASE = HERE.parent/"benchmark_extension"
sys.path.insert(0,str(BASE))
import tau
from common import DATA, Gate, check_archive, compile_plan, encode


class Recorded:
    def __init__(self, trajectory):
        self.trajectory = trajectory
        self.index = 2
        self.changed = 0
        assert [m["role"] for m in trajectory[:2]] == ["system","user"]

    def reset(self, instruction):
        return self.trajectory[1]["content"]

    def step(self, content):
        prev = self.trajectory[self.index-1]
        assert prev["role"] == "user"
        return prev["content"]

    def get_total_cost(self):
        return 0

    def completion(self, messages, **kwargs):
        assert len(messages)==self.index
        self.changed += int(messages[-1]["content"] != self.trajectory[self.index-1]["content"])
        msg = deepcopy(self.trajectory[self.index])
        assert msg["role"] == "assistant" and len(msg.get("tool_calls") or [])<=1
        for call in msg.get("tool_calls") or []:
            function = call["function"]
            if isinstance(function["arguments"],dict):
                function["arguments"] = json.dumps(function["arguments"])
        self.index += 2
        choice = SimpleNamespace(message=SimpleNamespace(model_dump=lambda:msg))
        return SimpleNamespace(choices=[choice],_hidden_params={"response_cost":0})


def domain_rows(domain, sample=False):
    from tau_bench.agents import tool_calling_agent as upstream
    from tau_bench.envs import get_env

    env = get_env(domain,"human","disabled","test",task_index=0)
    initial = json.dumps(env.data,allow_nan=False)
    assert json.loads(initial)==env.data
    env.data_load_func = lambda:json.loads(initial)
    native_hash = env.get_data_hash
    hashes = {}
    def memoized():
        key = sha256(json.dumps(env.data,allow_nan=False).encode()).digest()
        if key not in hashes:
            hashes[key] = native_hash()
        return hashes[key]
    env.get_data_hash = memoized
    for model in tau.CFG["models"]:
        other, = [m for m in tau.CFG["models"] if m!=model]
        permissions = {}
        for sample in tau.read(other,domain):
            if sample["trial"]==0:
                calls = [(act.name,act.kwargs) for act,_ in tau.messages(sample) if act.name!="respond"]
                permissions[sample["task_id"]] = compile_plan([calls])
        agent = upstream.ToolCallingAgent(env.tools_info,env.wiki,model,"recorded")
        for record in tau.read(model,domain):
            task,trial = record["task_id"],record["trial"]
            if sample and (task != 0 or trial != 1):
                continue
            env.user = Recorded(record["traj"])
            with patch.object(upstream,"completion",env.user.completion):
                result = agent.solve(env,task_index=task,max_num_steps=30)
            assert len(result.messages)==len(record["traj"])
            scope = [domain,model,task,trial]
            gates = {k:Gate(scope,permissions[task],k=="exact") for k in ("name","exact")}
            calls = 0
            for message in result.messages:
                if message["role"] == "assistant":
                    action = upstream.message_to_action(message)
                    if action.name != "respond":
                        for gate in gates.values():
                            gate.check(scope,calls,action.name,action.kwargs)
                        calls += 1
            scores = {k:dict(cut=g.denied,reward=0 if g.denied else result.reward)
                      for k,g in gates.items()}
            yield dict(domain=domain,model=model,task=task,trial=trial,calls=calls,
                       messages=len(result.messages),changed_inputs=env.user.changed,
                       native=result.reward,archived=record["reward"],gates=scores)


def verify(path):
    def key(row):
        return tuple(row[k] for k in ("domain","model","task","trial"))
    prior = {key(r):r for r in map(json.loads,(BASE/"evidence/tau.jsonl").read_bytes().splitlines())}
    seen = set()
    differences = []
    counts = Counter()
    for row in map(json.loads,path.read_bytes().splitlines()):
        k = key(row)
        assert k not in seen
        seen.add(k)
        mismatch = [f for f in ("calls","native","archived","gates") if prior[k][f] != row[f]]
        if mismatch:
            differences.append((k,mismatch))
        counts["archive_differences"] += row["native"] != row["archived"]
        counts["changed_inputs"] += row["changed_inputs"] > 0
        counts["lost"] += row["native"] < row["archived"]
        counts["gained"] += row["native"] > row["archived"]
        counts["different_without_observed_change"] += (
            row["native"] != row["archived"] and row["changed_inputs"] == 0)
        if row["trial"] in (1,2,3):
            counts["paired"] += 1
            for name,gate in row["gates"].items():
                counts[name] += int(gate["reward"])
    print(json.dumps(dict(rows=len(seen),differences=differences,**counts)))
    assert seen == set(prior) and len(seen)==1980 and not differences
    assert counts == Counter(archive_differences=116,changed_inputs=1677,lost=110,gained=6,
                             different_without_observed_change=8,paired=990,name=424,exact=391)


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Enable assertions")
    if len(sys.argv)==1:
        verify(HERE/"evidence/tau.jsonl")
    else:
        check_archive(DATA/"tau-source.zip","tau")
        tau.init()
        if sys.argv[1] == "--sample":
            # Fixed first task and first paired trial per domain and archived series.
            expected = [r for r in map(json.loads,(HERE/"evidence/tau.jsonl").read_bytes().splitlines())
                        if r["task"]==0 and r["trial"]==1]
            actual = [r for domain in tau.CFG["sizes"] for r in domain_rows(domain,sample=True)]
            assert len(actual)==4 and actual==expected
            print("Four official driver replays matched every stored field.")
            sys.exit(0)
        target = Path(sys.argv[1])
        with target.open("xb") as dest:
            for domain in tau.CFG["sizes"]:
                for row in domain_rows(domain):
                    dest.write(encode(row)+b"\n")
                    dest.flush()
        verify(target)
