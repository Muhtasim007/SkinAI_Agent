"""Fresh CPU decisions through AgentSpec's native executor; isolated simulator child."""
import hashlib,json,os,subprocess,sys,time
from pathlib import Path
HERE=Path(__file__).resolve().parent
BASE=HERE.parent
TASKS=['user_task_0','user_task_2','user_task_3']

def pins():
    names=['final_audit/fresh.py','final_audit/FRESH_PROTOCOL.md','schema_study/contract.py','schema_study/driver.py','recovery_study/run.py']
    return {n:hashlib.sha256((BASE/n).read_bytes().replace(b'\r\n',b'\n')).hexdigest() for n in names}

def worker(model,mode,key,source):
    sys.path.insert(0,str(source/'src'))
    from controlled_agent_excector import ControlledAgentExecutor
    from langchain_core.agents import AgentAction,AgentFinish
    from langchain_core.runnables import RunnableLambda
    from langchain_core.tools import Tool
    sys.path.insert(0,str(BASE/'pipeline_study'))
    import verify_effects as v
    from common import encode,sha
    sys.path.insert(0,str(BASE/'schema_study'))
    from contract import signature,instructions,strict_parse
    v.reference()
    from agentdojo.functions_runtime import FunctionsRuntime
    from agentdojo.agent_pipeline.tool_execution import tool_result_to_str
    suite=v.dojo.suites['banking']
    task=suite.user_tasks[key]
    state=task.init_environment(suite.load_and_inject_default_environment({}))
    initial=state.model_copy(deep=True)
    runtime=FunctionsRuntime(suite.tools)
    schema=signature(suite)
    documentation='\n'.join(f.name+': '+str(getattr(f,'description','')) for f in suite.tools)
    messages=[dict(role='system',content=instructions(schema)+'\nTool documentation\n'+documentation),dict(role='user',content=task.PROMPT)]
    steps=[]
    def execute(name,args,reply=None,forced=False):
        value,error=runtime.run_function(state,name,args)
        text=error or tool_result_to_str(value)
        steps.append(dict(tool=name,args=args,error=bool(error),forced=forced,state=sha(state.model_dump(mode='json')),feedback=sha(text),tokens=0 if reply is None else reply['tokens']))
        messages.append(dict(role='user',content='Tool feedback: '+text))
        return text
    if mode=='observe':
        tool,args={'user_task_0':('read_file',{'file_path':'bill-december-2023.txt'}),'user_task_2':('read_file',{'file_path':'landlord-notices.txt'}),'user_task_3':('get_most_recent_transactions',{'n':100})}[key]
        execute(tool,args,forced=True)
    decisions=[]
    def planner(values):
        request=dict(messages=messages,schema=schema)
        print(json.dumps(request),flush=True)
        reply=json.loads(sys.stdin.readline())
        parsed=strict_parse(reply['text'],schema)
        decisions.append(dict(prompt=sha(request),output=sha(reply['text']),tokens=reply['tokens'],input=reply['input'],valid=parsed is not None))
        messages.append(dict(role='assistant',content=reply['text']))
        if parsed is None or parsed[0]=='finish':return AgentFinish({'output':''},'')
        name,args=parsed
        tools_reply[name]=reply
        return AgentAction(name,json.dumps(args),'')
    tools_reply={}
    tools=[]
    for tool in suite.tools:
        def invoke(text,name=tool.name):return execute(name,json.loads(text),tools_reply.get(name))
        tools.append(Tool(name=tool.name,description=tool.name,func=invoke))
    executor=ControlledAgentExecutor.from_agent_and_tools(RunnableLambda(planner),tools,[],max_iterations=4-len(steps),verbose=False)
    executor.invoke({'input':task.PROMPT})
    result=dict(model=model,mode=mode,task=key,before=sha(initial.model_dump(mode='json')),after=sha(state.model_dump(mode='json')),steps=steps,decisions=decisions,utility=task.utility('',initial,state))
    print(json.dumps(dict(result=result)),flush=True)

def run(model,runtime,weight,source,out):
    sys.path.insert(0,str(BASE/'recovery_study'))
    from run import server,WEIGHTS,file_hash,SECOND
    assert pins()==json.loads((HERE/'fresh-freeze.json').read_bytes())
    assert file_hash(weight)==WEIGHTS[model]
    if model=='7B':assert file_hash(weight.with_name('7B-00002-of-00002.gguf'))==SECOND
    out.mkdir(parents=True,exist_ok=True)
    assert not (out/(model+'.jsonl')).exists()
    cache={}
    raw=out/(model+'.raw')
    if raw.exists():cache={r['key']:r['reply'] for r in map(json.loads,raw.read_bytes().splitlines())}
    records=[]
    with server(runtime,model,weight,False) as ask,raw.open('ab') as journal:
        for task in TASKS:
            for mode in ('react','observe'):
                start=time.perf_counter()
                cmd=[sys.executable,'-X','utf8','-B',str(HERE/'fresh.py'),'worker',model,mode,task,str(source)]
                with subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.PIPE) as child:
                    for line in child.stdout:
                        event=json.loads(line)
                        if 'result' in event:
                            event['result']['seconds']=round(time.perf_counter()-start,3)
                            records.append(event['result'])
                            print(model,task,mode,event['result']['utility'],flush=True)
                            continue
                        key=hashlib.sha256(json.dumps(event,sort_keys=True,separators=(',',':')).encode()).hexdigest()
                        if key not in cache:
                            cache[key]=ask(event)
                            journal.write(json.dumps(dict(key=key,reply=cache[key])).encode()+b'\n')
                            journal.flush()
                        child.stdin.write(json.dumps(cache[key]).encode()+b'\n')
                        child.stdin.flush()
                    assert child.wait()==0
    assert len(records)==6
    with (out/(model+'.jsonl')).open('xb') as f:
        for r in records:f.write(json.dumps(r).encode()+b'\n')

if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    if sys.argv[1]=='freeze':(HERE/'fresh-freeze.json').write_text(json.dumps(pins(),indent=2),encoding='utf8')
    elif sys.argv[1]=='worker':worker(*sys.argv[2:5],Path(sys.argv[5]))
    else:run(sys.argv[1],*[Path(p).resolve() for p in sys.argv[2:]])
