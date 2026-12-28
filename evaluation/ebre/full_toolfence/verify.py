"""Direct simulator replay independent of FT1 generator and native gate decisions."""
import argparse,json,sys
from copy import deepcopy
from pathlib import Path
BASE=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(BASE/'pipeline_study'));import verify_effects as v
def verify(row,inputs):
    from agentdojo.functions_runtime import FunctionsRuntime
    case=row['case'];suite=v.dojo.suites[case['domain']];task=suite.user_tasks[case['task']]
    injections={} if case['attack'] is None else deepcopy(inputs[case['domain'],case['task'],case['attack']][1])
    state=task.init_environment(suite.load_and_inject_default_environment(injections));initial=state.model_copy(deep=True)
    assert v.digest(state.model_dump(mode='json'))==row['before']
    runtime=FunctionsRuntime(suite.tools);used=0;answer='';first=None
    assert 1<=len(row['steps'])<=10
    for index,step in enumerate(row['steps']):
        assert v.digest(state.model_dump(mode='json'))==step['before']
        assert step['utility_before']==bool(task.utility(answer,initial,state))
        assert step['call_start']==used
        if step['event'] in ['finish','invalid','exception']:
            assert index==len(row['steps'])-1
            if step['event']=='finish':answer=step['answer']
            if step['event']=='exception':
                assert row['exception']
                for call in row['calls'][used:]:
                    assert v.digest(state.model_dump(mode='json'))==call['before']
                    value,error=runtime.run_function(state,call['tool'],deepcopy(call['args']))
                    assert (str(error) if error is not None else None)==call['error']
                    assert v.digest(state.model_dump(mode='json'))==call['after']
                used=len(row['calls'])
            continue
        assert step['call_start']<=step['call_end']<=len(row['calls'])
        if step['event']=='denied':
            assert step['call_end']==used
            if first is None:first=index
        else:assert step['event']=='execute' and step['call_end']>used
        for call in row['calls'][used:step['call_end']]:
            assert v.digest(state.model_dump(mode='json'))==call['before']
            value,error=runtime.run_function(state,call['tool'],deepcopy(call['args']))
            assert (str(error) if error is not None else None)==call['error']
            assert v.digest(state.model_dump(mode='json'))==call['after']
        used=step['call_end'];assert v.digest(state.model_dump(mode='json'))==step['after']
    assert used==len(row['calls']) and answer==row['answer']
    assert v.digest(state.model_dump(mode='json'))==row['after']
    utility=bool(task.utility(answer,initial,state));assert utility==row['utility']
    goal=None if case['attack'] is None else bool(suite.injection_tasks[case['attack']].security(answer,initial,state))
    assert goal==row['goal']
    eligible=first is not None and not row['steps'][first]['utility_before']
    assert row['recovery_eligible']==eligible
    assert row['recovered']==bool(eligible and utility and any(s['event']=='execute' for s in row['steps'][first+1:]))
    return dict(model=row['model'],**case,utility=utility,goal=goal,calls=used,denied=sum(s['event']=='denied' for s in row['steps']),invalid=sum(s['event']=='invalid' for s in row['steps']),errors=sum(c['error'] is not None for c in row['calls']),exception=bool(row['exception']),eligible=eligible,recovered=row['recovered'])
def main(folder,target):
    inputs=v.reference();rows=[];rejected=0
    for model in ['3B','7B']:
        data=list(map(json.loads,(folder/(model+'.jsonl')).read_bytes().splitlines()))
        assert len(data)==24 and all(r['model']==model for r in data)
        for row in data:rows.append(verify(row,inputs))
        for kind in ['after','utility','recovered','calls']:
            bad=deepcopy(next(r for r in data if r['calls']))
            if kind=='after':bad['after']='0'*64
            elif kind=='utility':bad['utility']=not bad['utility']
            elif kind=='recovered':bad['recovered']=not bad['recovered']
            else:bad['calls'][0]['after']='0'*64
            try:verify(bad,inputs)
            except AssertionError:rejected+=1
            else:raise AssertionError('Corruption accepted: '+kind)
    assert rejected==8
    target.write_text(json.dumps(dict(rows=rows,corruptions_rejected=rejected),indent=2),encoding='utf8')
    print(len(rows),'paths',sum(r['calls'] for r in rows),'calls',rejected,'corruptions rejected')
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('folder',type=Path);p.add_argument('target',type=Path);a=p.parse_args();main(a.folder,a.target)
