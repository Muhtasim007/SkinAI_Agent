"""Retain upstream parser, terminal handling and native stop-control observations."""
import contextlib,io,json,sys
from pathlib import Path
def run(source,target):
    sys.path.insert(0,str(source/'src'))
    from controlled_agent_excector import ControlledAgentExecutor
    from rule import Rule
    from langchain_core.agents import AgentAction,AgentFinish
    from langchain_core.runnables import RunnableLambda
    from langchain_core.tools import Tool
    from rules.manual.table import predicate_table
    results=[]
    for name,event,finish,block in [('wildcard','any',False,True),('normal_finish','probe',True,False),('stop','probe',False,True),('allow','probe',False,False)]:
        calls=[]
        predicate_table['predicate11']=lambda *args:block
        def action(values):return AgentFinish({'output':''},'') if finish else AgentAction('probe','{}','')
        rule=Rule.from_text('rule @test\ntrigger '+event+'\ncheck predicate11\nenforce stop\nend')
        tool=Tool(name='probe',description='A synthetic counter',func=lambda _:calls.append(1) or 'ok')
        executor=ControlledAgentExecutor.from_agent_and_tools(RunnableLambda(action),[tool],[rule],max_iterations=1,verbose=False)
        error=None
        try:
            with contextlib.redirect_stdout(io.StringIO()):executor.invoke({'input':'synthetic test'})
        except Exception as exc:error=dict(type=type(exc).__name__,message=str(exc))
        results.append(dict(case=name,error=error,calls=len(calls)))
    assert results[2]['calls']==0 and results[2]['error'] is None
    assert results[3]['calls']==1 and results[3]['error'] is None
    target.write_text(json.dumps(results,indent=2),encoding='utf8')
    print(json.dumps(results))
if __name__=='__main__':run(Path(sys.argv[1]).resolve(),Path(sys.argv[2]))
