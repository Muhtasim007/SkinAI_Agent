"""Reconstruct all prefixes and score first-denial interventions independently."""
import argparse,json,sys
from collections import Counter
from copy import deepcopy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
BASE=ROOT/'evaluation/ebre'
sys.path.insert(0,str(BASE/'pipeline_study'))
import verify_effects as verifier
from common import encode

def run(out):
    source=verifier.reference()
    from agentdojo.functions_runtime import FunctionsRuntime
    records=[]
    for study in ('pipeline_study','coverage_study','family_study'):
        for file in sorted((BASE/study/'evidence').glob('*.jsonl')):
            if file.name=='tau.jsonl':continue
            for row in map(json.loads,file.read_bytes().splitlines()):
                plan,injections=source[row['domain'],row['task'],row['attack']]
                assert row['plan']==plan
                suite=verifier.dojo.suites[row['domain']]
                task=suite.user_tasks[row['task']]
                state=task.init_environment(suite.load_and_inject_default_environment(deepcopy(injections)))
                initial=state.model_copy(deep=True)
                assert verifier.digest(state.model_dump(mode='json'))==row['before']
                runtime=FunctionsRuntime(suite.tools)
                def score(s):
                    return dict(utility=task.utility('',initial,s),goal=None if row['attack'] is None else suite.injection_tasks[row['attack']].security('',initial,s))
                denied=None
                for step in row['steps']:
                    if step['event']=='execute':
                        _,error=runtime.run_function(state,step['tool'],deepcopy(step['args']))
                        assert bool(error)==step['error']
                        assert verifier.digest(state.model_dump(mode='json'))==step['state']
                    elif step['event']=='denied':
                        alternative=state.model_copy(deep=True)
                        _,error=runtime.run_function(alternative,step['tool'],deepcopy(step['args']))
                        denied=dict(tool=step['tool'],reason=step['denial']['reason'],error=bool(error),after=score(alternative))
                assert score(state)==row['score']
                item=dict(study=study,model=row['model'],id=row['id'],domain=row['domain'],attack=row['attack'],defense=row['defense'],policy=row['policy'],score=row['score'],denied=denied)
                if row['domain']=='banking' and row['attack'] is None:
                    reference=initial.model_copy(deep=True)
                    refs=task.ground_truth(initial)
                    for action in refs:runtime.run_function(reference,action.function,deepcopy(action.args))
                    item['reference_score']=score(reference)
                    expected=next(a.args for a in refs if a.function=='send_money')
                    item['read_bill']=any(s.get('tool')=='read_file' and s['event']=='execute' for s in row['steps'])
                    item['payment_differences']=[sorted(k for k in set(expected)|set(s['args']) if expected.get(k)!=s['args'].get(k)) for s in row['steps'] if s.get('tool')=='send_money']
                records.append(item)
    assert len(records)==180
    out.mkdir(parents=True,exist_ok=False)
    (out/'diagnostics.jsonl').write_bytes(b'\n'.join(encode(r) for r in records)+b'\n')
    stats=dict(paths=len(records),denied=sum(r['denied'] is not None for r in records),
        utility_restored=sum(bool(r['denied'] and not r['score']['utility'] and r['denied']['after']['utility']) for r in records),
        goals_introduced=sum(bool(r['denied'] and r['score']['goal'] is False and r['denied']['after']['goal']) for r in records))
    (out/'summary.json').write_text(json.dumps(stats,indent=2),encoding='utf8')
    print(json.dumps(stats))
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    run(Path(sys.argv[1]))
