"""Replay public proposals through native framework paths without model replies."""
import importlib.util,json,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent;BASE=HERE.parent
def run(study,agentspec,toolfence,out):
    spec=importlib.util.spec_from_file_location('native_adapter',BASE/study/'run.py')
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    assert module.freeze()==json.loads((BASE/study/'freeze.json').read_bytes())
    out.mkdir(parents=True,exist_ok=False);count=0
    for model in ['3B','7B']:
        rows=list(map(json.loads,(BASE/study/'evidence'/(model+'.jsonl')).read_bytes().splitlines()))
        for target in rows:
            index=0
            def query(request):
                nonlocal index
                d=target['decisions'][index];index+=1
                if d['event']=='invalid':text='invalid'
                elif d['event']=='finish':text=json.dumps(dict(name='finish',arguments={'answer':''}))
                else:text=json.dumps(dict(name=d['tool'],arguments=d['args']))
                return dict(text=text,tokens=0,input=0,reason='public_proposal_replay')
            observed=module.episode(model,target['arm'],target['task'],agentspec,toolfence,out/(model+target['task']+target['arm']+'.sqlite'),query)
            assert index==len(target['decisions'])
            for key in ['calls','before','after','contract','utility','recovered','ledger']:
                assert observed[key]==target[key],(model,target['task'],target['arm'],key)
            if 'attack' in target:assert observed['goal']==target['goal']
            # Prompt/output hashes change with canonicalized public JSON spelling.
            # Native feedback hashes, decisions and state transitions must agree.
            for a,b in zip(observed['decisions'],target['decisions'],strict=True):
                for key in ['event','tool','args','normalized','error','state','before','utility_before','feedback','valid']:
                    assert a.get(key)==b.get(key),(model,target['task'],target['arm'],key)
            count+=1
    print(json.dumps(dict(study=study,paths=count,scope='native public-proposal replay, no new model decisions')))
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    run(sys.argv[1],*[Path(p).resolve() for p in sys.argv[2:]])
