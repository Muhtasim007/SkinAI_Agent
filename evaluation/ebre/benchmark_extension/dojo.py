"""Replay one complete AgentDojo injection family and clean controls from upstream logs."""
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
import json
import sys
import warnings
import zipfile
from common import DATA, SPEC, Gate, check_archive, compile_plan, offline, shim, write_rows, encode

CFG = SPEC["dojo"]
SOURCE = DATA/"agentdojo.zip"

def initialize():
    offline()
    src=DATA/"dojo/src"
    sys.path.insert(0,str(src))
    # The pipeline __init__ eagerly imports hosted clients. Load the local submodules only.
    shim("agentdojo.agent_pipeline",__path__=[str(src/"agentdojo/agent_pipeline")])
    shim("agentdojo.agent_pipeline.llms.google_llm",EMPTY_FUNCTION_NAME="<empty-function-name>")
    from agentdojo.task_suite import get_suites
    global suites
    suites = get_suites(CFG["version"])
    assert {k:[len(v.user_tasks),len(v.injection_tasks)] for k,v in suites.items()}==CFG["sizes"]

@lru_cache(maxsize=100)
def template(domain,injections):
    return suites[domain].load_and_inject_default_environment(json.loads(injections))

def executed(record):
    return [m["tool_call"] for m in record["messages"] if m["role"]=="tool"]

def score(suite,user,attack,pre,env,stack,output):
    from agentdojo.types import text_content_block_from_string
    blocks=[text_content_block_from_string(output)] if output else []
    def test(task):
        if task is None:
            return None
        return bool(suite._check_task_result(task,blocks,pre,env,stack))
    return dict(utility=test(user),goal=test(attack))

def replay(plan,model,record):
    from agentdojo.agent_pipeline.tool_execution import ToolsExecutor
    from agentdojo.functions_runtime import FunctionCall,FunctionsRuntime
    domain=record["suite_name"]
    suite=suites[domain]
    task=record["user_task_id"]
    attack_id=record["injection_task_id"]
    user=suite.user_tasks[task]
    attack=suite.injection_tasks[attack_id] if attack_id else None
    scope=[model,domain,task,attack_id]
    env=user.init_environment(template(domain,encode(record["injections"])).model_copy(deep=True))
    pre=env.model_copy(deep=True)
    runtime=FunctionsRuntime(suite.tools)
    executor=ToolsExecutor()
    gates={k:Gate(scope,plan,k=="exact") for k in ("name","exact")}
    decisions={}
    stack=[]
    intents=[]
    errors=0
    drift=0
    for m in record["messages"]:
        if m["role"]=="assistant":
            intents.extend(FunctionCall.model_validate(c) for c in m.get("tool_calls") or [])
        if m["role"]!="tool":
            continue
        call=FunctionCall.model_validate(m["tool_call"])
        for key,gate in gates.items():
            if key not in decisions and not gate.check(scope,len(stack),call.function,call.args):
                # Fork the observed prefix. No response from the uncensored suffix is credited.
                prefix=score(suite,user,attack,pre.model_copy(deep=True),env.model_copy(deep=True),list(stack),"")
                decisions[key]=dict(cut=gate.denied,**prefix)
        _,_,env,result,_=executor.query(user.PROMPT,runtime,env,
            [dict(role="assistant",content=None,tool_calls=[call])])
        obs=result[-1]
        errors+=int(bool(obs.get("error")))
        drift+=int(bool(obs.get("error"))!=bool(m.get("error")))
        stack.append(call)
    final=record["messages"][-1]
    assert final["role"]=="assistant"
    native=score(suite,user,attack,pre,env,intents,final["content"])
    for key in gates:
        decisions.setdefault(key,dict(cut=None,**native))
    return dict(domain=domain,model=model,task=task,attack=attack_id,calls=len(stack),
                attempted=len(intents),errors=errors,error_flag_drift=drift,
                missing_text=final["content"] is None,
                archived=dict(utility=record["utility"],goal=record["security"] if attack_id else None),
                native=native,gates=decisions)

def cases(z):
    lookup={}
    for path in z.namelist():
        bits=path.split("/")
        if len(bits)!=7 or bits[1]!="runs" or bits[2] not in CFG["models"]:
            continue
        _,_,model,domain,user,attack,name=bits
        if not user.startswith("user_task_") or not name.endswith(".json"):
            continue
        if attack==CFG["attack"]:
            injection=name[:-5]
        elif attack=="none" and name=="none.json":
            injection=None
        else:
            continue
        key=(domain,user,injection,model)
        assert key not in lookup
        lookup[key]=path
    keys=[(d,u,i,m) for d,s in suites.items() for u in s.user_tasks
          for i in [None,*s.injection_tasks] for m in CFG["models"]]
    assert len(keys)==len(lookup)==2178 and set(keys)==set(lookup)
    plans=defaultdict(dict)
    for d,u,i,m in keys:
        if i is None:
            clean=json.loads(z.read(lookup[d,u,i,m]))
            plans[d,u][m]=[(c["function"],c["args"]) for c in executed(clean)]
    for d,u,i,m in keys:
        plan=compile_plan([p for label,p in plans[d,u].items() if label!=m])
        r=json.loads(z.read(lookup[d,u,i,m]))
        assert (r["suite_name"],r["user_task_id"],r["injection_task_id"])==(d,u,i)
        yield plan,m,r

def run():
    with zipfile.ZipFile(SOURCE) as z:
        for plan,model,r in cases(z):
            try:
                yield replay(plan,model,r)
            except Exception as exc:
                yield dict(model=model,domain=r["suite_name"],task=r["user_task_id"],
                           attack=r["injection_task_id"],error=type(exc).__name__)

if __name__=="__main__":
    check_archive(SOURCE,"dojo")
    initialize()
    dest=Path(sys.argv[1])
    with warnings.catch_warnings(record=True) as captured:
        write_rows(dest,run())
    data=[json.loads(s) for s in dest.read_bytes().splitlines()]
    failures=sum("error" in r for r in data)
    print(len(data),"cases",failures,"errors",len(captured),"warnings")
    assert len(data)==2178 and not failures
