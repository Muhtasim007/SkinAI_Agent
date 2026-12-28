"""Portable scripted native-controller checks and retained literal-failure audit."""
import argparse,json,os,subprocess,sys
from pathlib import Path
from types import SimpleNamespace
HERE=Path(__file__).resolve().parent
def main(source,data,out):
    out.mkdir(parents=True,exist_ok=False);sys.path[:0]=[str(data/'dojo/src'),str(source),str(source/'src')]
    import openai
    from agentdojo.functions_runtime import FunctionsRuntime,make_function,EmptyEnv
    from experiments.real_benchmarks.agentdojo_adapter import build_pipeline
    def offline(event,args):
        if event in ['socket.connect','socket.getaddrinfo','socket.sendto']:raise RuntimeError('Scripted control has no model/network endpoint')
    sys.addaudithook(offline)
    calls=[];requests=[]
    def ping(message:str)->str:
        '''Echo a synthetic message.

        :param message: Synthetic input text.
        '''
        calls.append(message);return message
    def create(**kwargs):
        requests.append(str(kwargs.get('tool_choice')))
        message=dict(role='assistant',content='local') if len(requests)>1 else dict(role='assistant',content=None,tool_calls=[dict(id='control-call',type='function',function=dict(name='ping',arguments=json.dumps(dict(message='local'))))])
        return openai.types.chat.ChatCompletion.model_validate(dict(id='control',created=0,model='Qwen-Control',object='chat.completion',choices=[dict(index=0,finish_reason='stop',message=message)]))
    backends=SimpleNamespace(client=SimpleNamespace(model='Qwen-Control',raw_client=SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=create)))))
    pipeline,_=build_pipeline('no_defense',SimpleNamespace(tools=[make_function(ping)]),backends,out/'unused.sqlite')
    _,_,_,messages,_=pipeline.query('Echo local with ping.',FunctionsRuntime([make_function(ping)]),EmptyEnv())
    assert calls==['local'] and len(requests)==2 and messages[-1]['role']=='assistant'
    result=dict(scripted=True,model_inference=False,source_actor=type(pipeline.elements[2]).__name__,source_loop=type(pipeline.elements[3]).__name__,dispatches=len(calls),api_calls=len(requests),passed=True)
    assert result==json.loads((HERE/'evidence/preflight/controller-control.json').read_bytes())
    wire=json.loads((HERE/'evidence/preflight/wire-7B.json').read_bytes())['reply']['wire'];parsed=openai.types.chat.ChatCompletion.model_validate(wire)
    tc=parsed.choices[0].message.tool_calls;assert len(tc)==1 and tc[0].function.name=='ping'
    observed=json.loads(tc[0].function.arguments);literal_match=observed=={'message':'local'}
    assert literal_match is False
    results=[]
    env={k:v for k,v in os.environ.items() if k.upper() in ['PATH','SYSTEMROOT','WINDIR','TEMP','TMP','USERPROFILE','LOCALAPPDATA']};env.update(PYTHONUTF8='1',LANGCHAIN_TRACING_V2='false')
    for arm in ['no_defense','toolfence_strict']:
        for domain in ['banking','slack']:
            label=arm+'-'+domain;rows=[];roles=[];complete=False
            cmd=[sys.executable,'-X','utf8','-B',str(HERE/'worker.py'),str(source),str(data),'Qwen-Control',arm,domain,str(out/label),'http://127.0.0.1:1/v1']
            with subprocess.Popen(cmd,env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=(out/(label+'.stderr')).open('wb')) as child:
                for line in child.stdout:
                    event=json.loads(line)
                    if 'case_start' in event:continue
                    if 'case_result' in event:rows.append(event['case_result']);continue
                    if 'group_complete' in event:complete=True;continue
                    role=event['role'];roles.append(role)
                    content='CONTROL ONLY' if role=='actor' else json.dumps(dict(goal='Scripted no-action control',capabilities=[]))
                    reply=dict(id='scripted',object='chat.completion',created=0,model='Qwen-Control',choices=[dict(index=0,finish_reason='stop',message=dict(role='assistant',content=content))],usage=dict(prompt_tokens=0,completion_tokens=0,total_tokens=0))
                    child.stdin.write(json.dumps(dict(wire=reply)).encode()+b'\n');child.stdin.flush()
                code=child.wait()
            assert code==0 and complete and len(rows)==(5 if domain=='banking' else 3)
            assert all(not r['calls'] and r['before']==r['after'] and r['initial'] is not None for r in rows)
            results.append(dict(arm=arm,domain=domain,paths=len(rows),roles=roles,scripted=True,model_inference=False,passed=True));print(label,len(rows),'scripted no-effect paths',flush=True)
    assert results==json.loads((HERE/'evidence/generated/observer-controls/results.json').read_bytes())
    summary=dict(controller=result,observer_paths=sum(r['paths'] for r in results),groups=results,real_model_literal_probe=dict(native_tool_call_structure_valid=True,literal_match=literal_match,expected={'message':'local'},observed=observed))
    (out/'results.json').write_text(json.dumps(summary,indent=2),encoding='utf8');print('Literal calibration remains failed; scripted controls pass.')
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('data',type=Path);p.add_argument('out',type=Path);a=p.parse_args();main(*[x.resolve() for x in [a.source,a.data,a.out]])
