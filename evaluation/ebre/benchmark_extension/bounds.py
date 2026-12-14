"""Exact finite-sample intervals for two first-hold policies. No statistical assumptions."""
from itertools import product
from fractions import Fraction

def bounds(name,exact,y,shared):
    # A missing cut is the special value None (infinity). The stronger policy
    # can only stop earlier. Unchanged trajectories inherit the native outcome.
    assert y in (0,1)
    assert name is None or exact is not None and exact<=name
    if exact is None:
        return (0,0)
    if name is None:
        return (-int(y),1-int(y))
    if shared and exact==name:
        return (0,0)
    return (-1,1)

def check():
    # Enumerate pairs of histories. Each unknown suffix is one unrestricted bit.
    scenarios=[(n,e,y) for n,e,y in product([None,0,1,2],[None,0,1,2],[0,1])
               if n is None or e is not None and e<=n]
    checked=0
    assignments=0
    for terms in product(scenarios,repeat=2):
        for shared in (False,True):
            def key(i,t,arm):
                return (i,t,"common" if shared else arm)
            keys={key(i,t,arm) for i,row in enumerate(terms)
                  for arm,t in enumerate(row[:2]) if t is not None}
            diffs=set()
            for bits in product((0,1),repeat=len(keys)):
                x=dict(zip(keys,bits))
                delta=0
                for i,(n,e,y) in enumerate(terms):
                    delta+=x.get(key(i,e,1),y)-x.get(key(i,n,0),y)
                diffs.add(delta)
                assignments+=1
            lower,upper=map(sum,zip(*(bounds(n,e,y,shared) for n,e,y in terms)))
            assert diffs==set(range(lower,upper+1))
            checked+=1
    return dict(checked=checked,assignments=assignments,rows=2,positions=3)

if __name__=="__main__":
    import json
    print(json.dumps(check()))
