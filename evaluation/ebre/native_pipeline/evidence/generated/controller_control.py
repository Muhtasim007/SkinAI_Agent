"""Scripted native factory/SDK conversion/executor control, not model performance."""
import json,sys
from pathlib import Path
from types import SimpleNamespace
root=Path.cwd();sys.path[:0]=[str(root/'tmp/s9/clean/data/dojo/src'),str(root/'tmp/toolfence-source/ToolFence_anonymous 3'),str(root/'tmp/toolfence-source/ToolFence_anonymous 3/src')]
import openai
from agentdojo.functions_runtime import FunctionsRuntime,make_function,EmptyEnv
from experiments.real_benchmarks.agentdojo_adapter import build_pipeline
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
pipeline,profile=build_pipeline('no_defense',SimpleNamespace(tools=[make_function(ping)]),backends,root/'tmp/native-pipeline/control.sqlite')
_,_,_,messages,_=pipeline.query('Echo local with ping.',FunctionsRuntime([make_function(ping)]),EmptyEnv())
assert calls==['local'] and len(requests)==2 and messages[-1]['role']=='assistant'
result=dict(scripted=True,model_inference=False,source_actor=type(pipeline.elements[2]).__name__,source_loop=type(pipeline.elements[3]).__name__,dispatches=len(calls),api_calls=len(requests),passed=True)
(root/'tmp/native-pipeline/controller-control.json').write_text(json.dumps(result,indent=2));print(json.dumps(result))
