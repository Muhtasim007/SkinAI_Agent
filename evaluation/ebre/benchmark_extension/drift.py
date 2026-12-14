"""Diagnostic after unexpected archived versus native reward disagreements."""
from collections import Counter
import json
import sys
import zipfile
from pathlib import Path
from common import DATA, SPEC, write_rows,check_archive

def classify(observed,archived):
    if observed==archived:
        return None
    try:
        x,y=json.loads(observed),json.loads(archived)
        if x==y:
            return "format"
        if isinstance(x,dict) and isinstance(y,dict) and set(x)==set(y):
            if {k for k in x if x[k]!=y[k]}=={"address"}:
                return "address_only"
        return "other_json"
    except (ValueError,TypeError):
        return "other_text"

def diagnostic(domain,model,task,tags,**extra):
    return dict(domain=domain,model=model,task=task,first=next((i for i,t in enumerate(tags) if t),None),
                mismatches=sum(t is not None for t in tags),categories=dict(Counter(t for t in tags if t)),
                calls=len(tags),**extra)

def tau_rows():
    import tau
    check_archive(DATA/"tau-source.zip","tau")
    tau.init()
    from tau_bench.envs import get_env
    for domain in SPEC["tau"]["sizes"]:
        env=get_env(domain,"human","disabled","test",task_index=0)
        snapshot=json.dumps(env.data)
        for model in SPEC["tau"]["models"]:
            for row in tau.read(model,domain):
                world=json.loads(snapshot)
                tags=[]
                for action,reply in tau.messages(row):
                    if action.name=="respond":
                        if "###STOP###" in reply["content"]:
                            break
                        continue
                    fn=env.tools_map.get(action.name)
                    try:
                        obs=fn.invoke(data=world,**action.kwargs) if fn else "Unknown action "+action.name
                    except Exception as exc:
                        obs=f"Error: {exc}"
                    tags.append(classify(obs,reply["content"]))
                    if action.name in env.terminate_tools:
                        break
                yield diagnostic(domain,model,row["task_id"],tags,trial=row["trial"])

def dojo_rows():
    import dojo
    check_archive(dojo.SOURCE,"dojo")
    dojo.initialize()
    from agentdojo.functions_runtime import FunctionCall,FunctionsRuntime
    from agentdojo.agent_pipeline.tool_execution import ToolsExecutor
    from common import encode
    with zipfile.ZipFile(dojo.SOURCE) as z:
        for _,model,r in dojo.cases(z):
            d,u=r["suite_name"],r["user_task_id"]
            suite=dojo.suites[d]
            task=suite.user_tasks[u]
            env=task.init_environment(dojo.template(d,encode(r["injections"])).model_copy(deep=True))
            rt=FunctionsRuntime(suite.tools)
            tags=[]
            for m in r["messages"]:
                if m["role"]!="tool":
                    continue
                call=FunctionCall.model_validate(m["tool_call"])
                _,_,env,msgs,_=ToolsExecutor().query(task.PROMPT,rt,env,
                        [dict(role="assistant",content=None,tool_calls=[call])])
                obs=msgs[-1]
                txt=obs["content"][0]["content"]
                tag=classify(txt,m["content"])
                if m.get("error")!=obs.get("error"):
                    tag="error_difference"
                tags.append(tag)
            yield diagnostic(d,model,u,tags,attack=r["injection_task_id"])

if __name__=="__main__":
    name=sys.argv[1]
    out=Path(sys.argv[2])/f"{name}_drift.jsonl"
    write_rows(out,{"tau":tau_rows,"dojo":dojo_rows}[name]())
    print(name,len(out.read_bytes().splitlines()))
