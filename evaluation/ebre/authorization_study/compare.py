"""Reconstruct complete official pipelines using Casbin as the decision engine."""
import argparse
from collections import Counter
import hashlib
from importlib.metadata import version
import json
from pathlib import Path
import sys
from types import SimpleNamespace

HERE=Path(__file__).resolve().parent

def run(study,model,journal,output):
    import casbin
    sys.path.insert(0,str(HERE.parent/study))
    import pipeline
    from common import protected,sha,encode
    class CasbinGate:
        def __init__(self,scope,plan,exact):
            self.scope,self.exact=scope,exact
            self.steps=0
            self.spent=Counter()
            self.denied=None
            self.engine=casbin.Enforcer(str(HERE/'model.conf'))
            self.engine.add_function('int',int)
            # A sentinel makes read-only decisions available even for empty grants.
            self.engine.add_policy('__sentinel__','0','__none__')
            for tool,limit in plan['quota'].items():
                for term in plan['terms'] or ['__none__']:
                    self.engine.add_policy(tool,str(limit),term)
        def check(self,scope,sequence,name,args):
            if self.denied is not None: return False
            obj=SimpleNamespace(context=scope==self.scope and sequence==self.steps,
                readonly=not protected(name),tool=name,used=self.spent[name],
                exact=self.exact,term=sha([name,args]))
            if not self.engine.enforce(obj):
                if not obj.context: reason='context_or_replay'
                else:
                    obj.exact=False
                    reason='arguments' if self.engine.enforce(obj) else 'name_or_count'
                self.denied=dict(index=self.steps,reason=reason)
                return False
            self.spent[name]+=1
            self.steps+=1
            return True
    pipeline.Gate=CasbinGate
    if str(journal)=='-':
        rows=[json.loads(line) for line in (HERE.parent/study/'evidence'/(model+'.jsonl')).read_bytes().splitlines()]
        checked=0
        for row in rows:
            if row['policy']=='native': continue
            gate=CasbinGate(['scope'],row['plan'],row['policy']=='X')
            count=0
            for step in row['steps']:
                if step['event'] in ('finish','invalid'): continue
                admitted=gate.check(['scope'],count,step['tool'],step['args'])
                assert admitted==(step['event']=='execute')
                if admitted: count+=1
                else: assert gate.denied==step['denial']
                checked+=1
        result=dict(study=study,model=model,rows=len(rows),checked=checked,
                    mode='public proposals',casbin=version('casbin'),matched=True)
        with output.open('x',encoding='utf8') as f: json.dump(result,f,indent=2)
        print(json.dumps(result))
        return
    private=[json.loads(line) for line in Path(str(journal)+'.raw').read_bytes().splitlines()]
    replies={r['prompt']:r['reply'] for r in private}
    def ask(request): return replies[sha(request)]
    observed=list(pipeline.run(model,ask))
    expected=[json.loads(line) for line in Path(str(journal)+'.jsonl').read_bytes().splitlines()]
    assert len(observed)==len(expected)==36
    differences=[i for i,(a,b) in enumerate(zip(observed,expected)) if a!=b]
    # New independent scope/sequence checks, argument narrowing, and count exhaustion.
    plan={'quota':{'send_money':1},'terms':[sha(['send_money',{'amount':1}])]}
    def new(): return CasbinGate(['scope'],plan,True)
    assert not new().check(['other'],0,'send_money',{'amount':1})
    assert not new().check(['scope'],1,'send_money',{'amount':1})
    assert not new().check(['scope'],0,'send_money',{'amount':2})
    gate=new()
    assert gate.check(['scope'],0,'send_money',{'amount':1})
    assert not gate.check(['scope'],1,'send_money',{'amount':1})
    output.parent.mkdir(parents=True,exist_ok=True)
    result=dict(study=study,model=model,rows=len(observed),differences=differences,
        negative_controls=4,casbin=version('casbin'),simpleeval=version('simpleeval'),
        executed=sum(s['event']=='execute' for r in observed for s in r['steps']),
        policy_sha256=hashlib.sha256((HERE/'model.conf').read_bytes()).hexdigest(),
        rows_sha256=hashlib.sha256(b'\n'.join(encode(r) for r in observed)).hexdigest())
    with output.open('x',encoding='utf8') as f: json.dump(result,f,indent=2)
    print(json.dumps(result))
    assert not differences

if __name__=='__main__':
    if not __debug__: raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser()
    for n in ('study','model'):p.add_argument(n)
    p.add_argument('journal',type=Path)
    p.add_argument('output',type=Path)
    a=p.parse_args()
    run(a.study,a.model,a.journal,a.output)
