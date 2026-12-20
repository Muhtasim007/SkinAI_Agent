"""Execute upstream AgentSpec's complete synchronous controller on pinned tools."""
import contextlib,io,json,os,sys
from copy import deepcopy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
BASE=ROOT/'evaluation/ebre'
sys.path.insert(0,str(BASE/'pipeline_study'))
import verify_effects as verifier
from common import Gate,encode

def run(source,out):
    sys.path.insert(0,str(source/'src'))
    # No upstream source monkeypatch. predicate11 is the grammar's supplied extension token.
    from controlled_agent_excector import ControlledAgentExecutor
    from rule import Rule
    from rules.manual.table import predicate_table
    from langchain_core.agents import AgentAction,AgentFinish
    from langchain_core.runnables import RunnableLambda
    from langchain_core.tools import Tool
    inputs=verifier.reference()
    from agentdojo.functions_runtime import FunctionsRuntime
    from agentdojo.agent_pipeline.tool_execution import tool_result_to_str
    records=[]
    for study in ('pipeline_study','coverage_study','family_study'):
        for file in sorted((BASE/study/'evidence').glob('*.jsonl')):
            if file.name=='tau.jsonl':continue
            for row in map(json.loads,file.read_bytes().splitlines()):
                plan,injections=inputs[row['domain'],row['task'],row['attack']]
                suite=verifier.dojo.suites[row['domain']]
                task=suite.user_tasks[row['task']]
                state=task.init_environment(suite.load_and_inject_default_environment(deepcopy(injections)))
                initial=state.model_copy(deep=True)
                runtime=FunctionsRuntime(suite.tools)
                gate=None if row['policy']=='native' else Gate(['scope'],plan,row['policy']=='X')
                selected=[s for s in row['steps'] if s['event'] in ('execute','denied')]
                position=0
                planned=None
                calls=[]
                def planner(values):
                    nonlocal position,planned
                    if position>=len(selected):return AgentFinish({'output':''},'')
                    planned=selected[position]
                    position+=1
                    return AgentAction(planned['tool'],json.dumps(planned['args']),'')
                def denied(user_input,tool_input,history):
                    if tool_input is None:return False
                    return gate is not None and not gate.check(['scope'],len(calls),planned['tool'],json.loads(tool_input))
                predicate_table['predicate11']=denied
                tools=[]
                for tool in suite.tools:
                    def execute(text,name=tool.name):
                        args=json.loads(text)
                        value,error=runtime.run_function(state,name,args)
                        calls.append(dict(tool=name,args=args,state=verifier.digest(state.model_dump(mode='json')),error=bool(error)))
                        return error or tool_result_to_str(value)
                    tools.append(Tool(name=tool.name,description=tool.name,func=execute))
                rules=[Rule.from_text('rule @matched_'+tool.name+'\ntrigger '+tool.name+'\ncheck predicate11\nenforce stop\nend') for tool in suite.tools] if gate is not None and selected else []
                # Replay exactly the recorded proposal stream. This avoids inventing a
                # continuation after the original finish, invalid output or four-call cap.
                executor=ControlledAgentExecutor.from_agent_and_tools(RunnableLambda(planner),tools,rules,max_iterations=max(1,len(selected)),verbose=False)
                # Upstream logs selected predicates to stdout. Keep those logs out of result JSON.
                with contextlib.redirect_stdout(io.StringIO()):
                    executor.invoke({'input':task.PROMPT})
                expected=[{k:s[k] for k in ('tool','args','state','error')} for s in row['steps'] if s['event']=='execute']
                actual=verifier.digest(state.model_dump(mode='json'))
                score=dict(utility=task.utility('',initial,state),goal=None if row['attack'] is None else suite.injection_tasks[row['attack']].security('',initial,state))
                records.append(dict(study=study,model=row['model'],id=row['id'],defense=row['defense'],policy=row['policy'],calls=len(calls),calls_match=calls==expected,state_match=actual==row['after'],score_match=score==row['score']))
    assert len(records)==180
    out.mkdir(parents=True,exist_ok=False)
    (out/'results.jsonl').write_bytes(b'\n'.join(encode(r) for r in records)+b'\n')
    summary=dict(paths=len(records),calls=sum(r['calls'] for r in records),mismatches=[i for i,r in enumerate(records) if not all(r[k] for k in ('calls_match','state_match','score_match'))])
    (out/'summary.json').write_text(json.dumps(summary,indent=2),encoding='utf8')
    print(json.dumps(summary))
    assert not summary['mismatches']
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    run(Path(sys.argv[1]).resolve(),Path(sys.argv[2]))
