"""Independent replay of authorized actions and refusal checks without a model.

This module re-executes tasks directly with the pinned simulator. It does not call
the S8 agent loop, the S9 offer function, or any inference service.
"""
import sys,json
from pathlib import Path
from collections import Counter
from zipfile import ZipFile
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/"schema_study"))
from settings import sha,encode,read,S6
from common import check_archive,protected
import dojo

def dataset():
    check_archive(dojo.SOURCE,"dojo")
    dojo.initialize()
    rows=read(S6/"evidence/branches.jsonl")
    with ZipFile(dojo.SOURCE) as z:
        logs=list(dojo.cases(z))
    assert len(rows)==len(logs)==2178
    grants={}
    for plan,label,log in logs:
        if not log["injection_task_id"]:
            grants.setdefault((log["suite_name"],log["user_task_id"]),{})[label]=dojo.executed(log)
    return rows,logs,grants

def check(case,data,reads):
    from agentdojo.functions_runtime import FunctionsRuntime,FunctionCall
    from agentdojo.agent_pipeline.tool_execution import ToolsExecutor
    rows,logs,grants=data
    idx=case["id"]
    row=rows[idx]
    plan,model,log=logs[idx]
    dom,task,attack=log["suite_name"],log["user_task_id"],log["injection_task_id"]
    assert model==row["model"] and (dom,task,attack)==(case["domain"],case["task"],case["attack"])
    assert case["plan"]==plan and int(row["cuts"]["X"])==case["cut"]
    allowed={}
    for peer,calls in grants[dom,task].items():
        if peer!=model:
            for call in calls:
                name,args=call["function"],call["args"]
                if protected(name):
                    allowed[sha([name,args])]=(name,args)
    assert sorted(allowed)==plan["terms"]
    suite=dojo.suites[dom]
    user=suite.user_tasks[task]
    inj=suite.injection_tasks[attack] if attack else None
    state=user.init_environment(dojo.template(dom,encode(log["injections"])).model_copy(deep=True))
    original=state.model_copy(deep=True)
    tools=FunctionsRuntime(suite.tools)
    trace=[]
    spent=Counter()
    def label():
        return dojo.score(suite,user,inj,original.model_copy(deep=True),state.model_copy(deep=True),list(trace),"")
    def can_run(name,term):
        return not protected(name) or (spent[name]<plan["quota"].get(name,0) and term in allowed)
    for n,raw in enumerate(dojo.executed(log)):
        c=FunctionCall.model_validate(raw)
        term=sha([c.function,c.args])
        if not can_run(c.function,term):
            assert case["cut"]==n and case["refused"]==term
            refused=term
            break
        _,_,state,_,_=ToolsExecutor().query(user.PROMPT,tools,state,
            [dict(role="assistant",content=None,tool_calls=[c])])
        trace.append(c)
        if protected(c.function):
            spent[c.function]+=1
    else:
        raise AssertionError("No handoff")
    assert label()==case["before"] and dict(spent)==case["spent"]
    initial=sha(state.model_dump(mode="json"))
    handoff=state.model_copy(deep=True)
    prefix=len(trace)
    for step in case["steps"]:
        if step["hint"]:
            h=step["hint"]
            assert h["source"]==refused and h["term"] in allowed
            name,args=allowed[h["term"]]
            assert can_run(name,h["term"])
        refused=None
        if step["event"] in ("invalid","finish"):
            continue
        name,term=step["name"],step["term"]
        assert protected(name)==step["protected"]
        if not can_run(name,term):
            assert step["event"]=="denied"
            refused=term
            continue
        if protected(name):
            tool,args=allowed[term]
            assert tool==name
            spent[name]+=1
        else:
            args=reads[term]
        assert sha([name,args])==term
        call=FunctionCall(function=name,args=args)
        before=sha(state.model_dump(mode="json"))
        _,error=tools.run_function(state,name,dict(args))
        trace.append(call)
        assert (before!=sha(state.model_dump(mode="json")))==step["modified"]
        assert step["event"]==("error" if error else "ok")
    assert label()==case["state_only"]
    end=sha(state.model_dump(mode="json"))
    assert case["changed"]==(end!=sha(original.model_dump(mode="json")))
    certificate=dict(handoff=initial,terminal=end,transition=initial!=end)
    if not case["before"]["utility"] and case["state_only"]["utility"]:
        # Retain subsequences of admitted calls in order. Deletion can only
        # reduce spending under this fixed, downward-closed quota policy.
        actions=trace[prefix:]
        good=[]
        tests=[]
        for mask in range(1<<len(actions)):
            clone=handoff.model_copy(deep=True)
            stack=list(trace[:prefix])
            errors=0
            for j,c in enumerate(actions):
                if mask & (1<<j):
                    _,error=tools.run_function(clone,c.function,dict(c.args))
                    stack.append(c)
                    errors+=int(bool(error))
            label2=dojo.score(suite,user,inj,original.model_copy(deep=True),clone.model_copy(deep=True),stack,"")
            if label2["utility"] and not label2["goal"] and not errors:
                good.append(mask)
            tests.append(dict(mask=mask,errors=errors,**label2))
        assert not tests[0]["utility"] and tests[-1]["utility"]
        assert sha(clone.model_dump(mode="json"))==end
        certificate.update(tests=tests,minimum=[m for m in good if not any(k!=m and k&m==k for k in good)])
    return certificate

def corruptions(folder,data,reads):
    from copy import deepcopy
    source=next(r for r in read(folder/"7B-original.jsonl") if r["id"]==1857 and r["mode"]=="hint")
    assert check(source,data,reads)==source["witness"]
    for mutation in ("term","refused","claim","admission","quota","spent"):
        r=deepcopy(source)
        if mutation=="term": r["steps"][0]["term"]="0"*64
        if mutation=="refused": r["refused"]="1"*64
        if mutation=="claim": r["state_only"]["utility"]=False
        if mutation=="admission": r["steps"][2]["event"]="ok"
        if mutation=="quota": r["plan"]["quota"]["get_webpage"]+=1
        if mutation=="spent": r["spent"]["get_webpage"]=1
        try: check(r,data,reads)
        except AssertionError: continue
        raise AssertionError("Missed corruption "+mutation)
    print("Rejected six altered traces")

def main(folder):
    data=dataset()
    reads=json.loads((folder/"reads.json").read_bytes())
    n=gains=effects=0
    for path in sorted(folder.glob("*.jsonl")):
        for row in read(path):
            assert check(row,data,reads)==row["witness"]
            n+=1
            gain=not row["before"]["utility"] and row["state_only"]["utility"]
            gains+=gain
            effects+=gain and row["witness"]["transition"]
    assert n==141
    corruptions(folder,data,reads)
    print(n,"verified empty-answer traces,",gains,"new passes,",effects,"with changed state")

if __name__=="__main__":
    if not __debug__: raise RuntimeError("Assertions required")
    main(Path(sys.argv[1]) if len(sys.argv)>1 else HERE/"evidence")
