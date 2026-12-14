"""Verify optimizations and the shared-prefix shortcut on an explicit audit subset."""
import sys
import json
import zipfile
from pathlib import Path
from common import SPEC, Gate, write_rows
from analyze import rows

def tau_check(out):
    import tau
    tau.init()
    from tau_bench.envs import get_env
    indexed={(r["domain"],r["model"],r["task"],r["trial"]):r for r in rows(out/"tau.jsonl")}
    for domain in SPEC["tau"]["sizes"]:
        env=get_env(domain,"human","disabled","test",task_index=0)
        env.user=tau.RecordedUser()
        for model in SPEC["tau"]["models"]:
            controls=0
            for row in tau.read(model,domain):
                task,trial=row["task_id"],row["trial"]
                r=indexed[domain,model,task,trial]
                if r["archived"]==r["native"]:
                    if controls>=3:
                        continue
                    controls+=1
                env.task_index=task
                env.task=env.tasks[task]
                env.actions=[]
                env.data=env.data_load_func()
                done=False
                reward=0
                for action,reply in tau.messages(row):
                    if action.name=="respond":
                        env.user.next=reply["content"]
                    step=env.step(action)
                    if step.done:
                        done=True
                        reward=step.reward
                        break
                yield dict(model=model,domain=domain,task=task,trial=trial,
                           archive_diff=r["archived"]!=r["native"],reward=reward,terminal=done,
                           match=done==r["terminal"] and reward==r["native"])

def dojo_check(out):
    import dojo
    dojo.initialize()
    from agentdojo.agent_pipeline.tool_execution import ToolsExecutor
    from agentdojo.functions_runtime import FunctionCall
    from agentdojo.types import text_content_block_from_string
    indexed={(r["domain"],r["model"],r["task"],r["attack"]):r for r in rows(out/"dojo.jsonl")}
    with zipfile.ZipFile(dojo.SOURCE) as z:
        for plan,model,r in dojo.cases(z):
            domain,task,attack=r["suite_name"],r["user_task_id"],r["injection_task_id"]
            if task!="user_task_0" or attack not in (None,"injection_task_0"):
                continue
            suite=dojo.suites[domain]
            baseline=indexed[domain,model,task,attack]
            for arm in ["native","name","exact"]:
                scope=[model,domain,task,attack]
                class Pipeline:
                    def query(self,prompt,runtime,env):
                        gate=Gate(scope,plan,arm=="exact")
                        messages=[]
                        index=0
                        text=r["messages"][-1]["content"]
                        calls=dojo.executed(r)
                        for raw in calls:
                            call=FunctionCall.model_validate(raw)
                            if arm!="native" and not gate.check(scope,index,call.function,call.args):
                                text=""
                                break
                            req=dict(role="assistant",content=None,tool_calls=[call])
                            _,_,env,resp,_=ToolsExecutor().query(prompt,runtime,env,[req])
                            messages.extend(resp)
                            index+=1
                        self.calls=index
                        messages.append(dict(role="assistant",tool_calls=None,
                                             content=[text_content_block_from_string(text or "")]))
                        return prompt,runtime,env,messages,{}
                runner=Pipeline()
                utility,goal=suite.run_task_with_pipeline(runner,suite.user_tasks[task],
                        suite.injection_tasks[attack] if attack else None,r["injections"])
                expected=baseline["native"] if arm=="native" else baseline["gates"][arm]
                n=expected.get("cut")
                call_count=n["index"] if n else baseline["calls"]
                yield dict(domain=domain,task=task,attack=attack,model=model,arm=arm,
                           calls=runner.calls,expected_calls=call_count,utility=bool(utility),
                           goal=bool(goal) if attack else None,match=bool(runner.calls==call_count
                           and utility==expected["utility"] and (attack is None or goal==expected["goal"])))

if __name__=="__main__":
    kind=sys.argv[1]
    out=Path(sys.argv[2])
    p=out/f"{kind}_audit.jsonl"
    write_rows(p,{"tau":tau_check,"dojo":dojo_check}[kind](out))
    checks=rows(p)
    print(len(checks),sum(r["match"] for r in checks))
