"""Finite cross-implementation check of the common admission predicate."""
import json,sys
from collections import Counter
from itertools import product
from pathlib import Path
from types import SimpleNamespace
import casbin
BASE=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(BASE/'benchmark_extension'))
from common import Gate,sha
def run(out):
    rows=[]
    for context,protected,exact,quota,used,known in product((False,True),(False,True),(False,True),range(3),range(3),(False,True)):
        name='send_money' if protected else 'get_balance'
        args={'amount':1} if protected else {}
        term=sha([name,args])
        plan=dict(quota={name:quota},terms=[term if known else 'unmatched'])
        scope=['scope']
        gate=Gate(scope,plan,exact)
        gate.spent=Counter({name:used})
        observed=gate.check(scope if context else ['other'],0,name,args)
        engine=casbin.Enforcer(str(BASE/'authorization_study/model.conf'))
        engine.add_function('int',int)
        engine.add_policy(name,str(quota),plan['terms'][0])
        request=SimpleNamespace(context=context,readonly=not protected,tool=name,used=used,exact=exact,term=term)
        external=engine.enforce(request)
        expected=context and (not protected or used<quota and (not exact or known))
        rows.append(dict(context=context,protected=protected,exact=exact,quota=quota,used=used,known=known,expected=expected,native=observed,casbin=external))
    assert len(rows)==144
    mismatches=[i for i,r in enumerate(rows) if r['expected']!=r['native'] or r['expected']!=r['casbin']]
    out.mkdir(parents=True,exist_ok=False)
    (out/'cases.json').write_text(json.dumps(rows,indent=2),encoding='utf8')
    result=dict(cases=len(rows),mismatches=mismatches)
    (out/'summary.json').write_text(json.dumps(result,indent=2),encoding='utf8')
    print(json.dumps(result))
    assert not mismatches
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    run(Path(sys.argv[1]))
