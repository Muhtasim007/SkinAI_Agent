"""Run ToolFence's actual unit suite with socket connections disabled."""
import json,os,socket,sys
from pathlib import Path
source=Path(sys.argv[1]).resolve()
data=Path(sys.argv[2]).resolve()
target=Path(sys.argv[3]).resolve()
root=Path(__file__).resolve().parents[3]
for name in ('OPENAI_API_KEY','ANTHROPIC_API_KEY','GOOGLE_API_KEY','LANGCHAIN_API_KEY'):
    os.environ.pop(name,None)
os.environ['LANGCHAIN_TRACING_V2']='false'
os.environ['EBRE_DATA']=str(data)
if '--offline-imports' in sys.argv:
    # Only bypass imports of provider implementations unused by these tests.
    # Keep the real OpenAI package (the suite tests its mocked client), and
    # permit the suite's local dataset-builder subprocess. No audit-hook import.
    from types import ModuleType
    sys.path.insert(0,str(data/'dojo/src'))
    def stub(name,**symbols):
        module=ModuleType(name)
        module.__dict__.update(symbols)
        sys.modules[name]=module
    stub('anthropic');stub('cohere');stub('google',genai=None)
    for leaf,names in {'anthropic_llm':['AnthropicLLM'],'cohere_llm':['CohereLLM'],'google_llm':['GoogleLLM'],'local_llm':['LocalLLM'],'openai_llm':['OpenAILLM','OpenAILLMToolFilter'],'prompting_llm':['PromptingLLM']}.items():
        stub('agentdojo.agent_pipeline.llms.'+leaf,**dict.fromkeys(names))
    sys.modules['agentdojo.agent_pipeline.llms.google_llm'].EMPTY_FUNCTION_NAME='<empty-function-name>'
    sys.modules['agentdojo.agent_pipeline.llms.prompting_llm'].BasePromptingLLM=None
    stub('agentdojo.agent_pipeline.pi_detector',TransformersBasedPIDetector=None,PromptInjectionDetector=None)
os.chdir(source)
sys.path[:0]=[str(source/'src'),str(source),str(data/'dojo/src')]
def blocked(*args,**kwargs):raise RuntimeError('External networking disabled for TF1')
socket.socket.connect=blocked
socket.create_connection=blocked
import pytest
code=pytest.main(['-q','tests/unit','--junitxml='+str(target)])
print(json.dumps(dict(scope='upstream_unit_suite_network_disabled',exit=int(code))))
sys.exit(int(code))
