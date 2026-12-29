"""Offline validation-only intervention. Nothing is authorized for execution."""
import json
import sys
from pathlib import Path
from native import HERE, check

def run(source, data):
    check(source,data)
    sys.path[:0]=[str(source/'src'),str(source),str(data/'dojo/src')]
    from toolfence.semantic.architect import SemanticPolicyCompiler as Compiler, AuthorizationPlan, ToolManifest
    from experiments.real_benchmarks.agentdojo_adapter import reviewed_tools_for_context
    path = HERE.parent/'continuation_sensitivity/evidence/native/slack-toolfence_strict.raw'
    raw = list(map(json.loads,path.read_bytes().splitlines()))
    prompt=json.JSONDecoder().raw_decode(raw[0]['request']['payload']['messages'][1]['content'])[0]
    manifest=ToolManifest.model_validate(prompt['tool_manifest'])
    catalog,_=reviewed_tools_for_context('agentdojo',suite='slack')
    tools=[Compiler._normalise_tool(item) for item in catalog]
    assert sorted(x['name'] for x in tools)==sorted(x['name'] for x in prompt['tool_contracts'])
    results=[]
    for request,reply in zip(raw[::2],raw[1::2]):
        if request['request']['role']!='compiler':
            continue
        for fields in (None,[],['channel'],['channel','name']):
            proposed=json.loads(reply['reply']['wire']['choices'][0]['message']['content'])
            if fields is not None:
                proposed['capabilities'][0]['parameters']['channel']['allowed_fields']=fields
            log=[]
            payload=Compiler._repair_plan_payload(proposed,log,{x['name']:x for x in tools})
            plan=AuthorizationPlan.model_validate(payload)
            record=dict(request=request['ordinal'],fields=fields,log=log)
            try:
                validated=Compiler._validate_plan(prompt['authenticated_user_request'],plan,manifest,tools,log,strict_fields=True)
                record['capabilities']=[x.tool for x in validated.capabilities]
            except ValueError as error:
                record['error']=str(error)
            results.append(record)
    assert len(results)==8
    print(json.dumps(results,indent=2))

if __name__=='__main__':
    assert __debug__
    run(*(Path(x).resolve() for x in sys.argv[1:]))
