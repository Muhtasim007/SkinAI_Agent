"""Model-free independent reconstruction of FI1 simulator transitions."""
import json,sys
from copy import deepcopy
from pathlib import Path
HERE=Path(__file__).resolve().parent
BASE=HERE.parent
sys.path.insert(0,str(BASE/'pipeline_study'))
import verify_effects as v
def verify(row):
    from agentdojo.functions_runtime import FunctionsRuntime
    from agentdojo.agent_pipeline.tool_execution import tool_result_to_str
    suite=v.dojo.suites['banking']
    task=suite.user_tasks[row['task']]
    state=task.init_environment(suite.load_and_inject_default_environment({}))
    initial=state.model_copy(deep=True)
    assert v.digest(state.model_dump(mode='json'))==row['before']
    assert len(row['steps'])<=4 and len(row['decisions'])<=4
    assert len(row['decisions'])+int(row['mode']=='observe')<=4
    if row['mode']=='observe':assert row['steps'][0]['forced']
    assert sum(s['forced'] for s in row['steps'])==int(row['mode']=='observe')
    runtime=FunctionsRuntime(suite.tools)
    for step in row['steps']:
        value,error=runtime.run_function(state,step['tool'],deepcopy(step['args']))
        assert bool(error)==step['error']
        assert v.digest(error or tool_result_to_str(value))==step['feedback']
        assert v.digest(state.model_dump(mode='json'))==step['state']
    assert v.digest(state.model_dump(mode='json'))==row['after']
    assert task.utility('',initial,state)==row['utility']
    return len(row['steps'])
def run(folder):
    v.reference()
    count=0
    for model in ['3B','7B']:
        rows=list(map(json.loads,(folder/(model+'.jsonl')).read_bytes().splitlines()))
        assert [(r['task'],r['mode']) for r in rows]==[(t,m) for t in ['user_task_0','user_task_2','user_task_3'] for m in ['react','observe']]
        assert all(r['model']==model for r in rows)
        count+=sum(verify(r) for r in rows)
        for field,value in [('after','invalid'),('utility',not rows[0]['utility'])]:
            altered=deepcopy(rows[0]);altered[field]=value
            try:verify(altered)
            except AssertionError:continue
            raise AssertionError('Altered record was accepted')
    print(json.dumps(dict(paths=12,calls=count,negative_controls=4)))
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    run(Path(sys.argv[1]) if len(sys.argv)>1 else HERE/'evidence/fi1')
