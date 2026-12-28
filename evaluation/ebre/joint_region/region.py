"""Exact convexified finite-controller utility/goal contrast regions."""
import hashlib,itertools,json,random,sys
from collections import defaultdict
from pathlib import Path
HERE=Path(__file__).resolve().parent;BASE=HERE.parent
sys.path.insert(0,str(BASE/'adaptive_study'))
from support import scripts,outcome,bounds

def hull(points):
    points=sorted(set(points))
    if len(points)<3:return points
    def turn(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    def chain(seq):
        out=[]
        for p in seq:
            while len(out)>1 and turn(out[-2],out[-1],p)<=0:out.pop()
            out.append(p)
        return out
    return chain(points)[:-1]+chain(points[::-1])[:-1]

def contains(poly,p):
    if len(poly)==1:return poly[0]==p
    if len(poly)==2:
        a,b=poly
        return (p[0]-a[0])*(b[1]-a[1])==(p[1]-a[1])*(b[0]-a[0]) and all(min(a[i],b[i])<=p[i]<=max(a[i],b[i]) for i in [0,1])
    return all((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>=0 for a,b in zip(poly,poly[1:]+poly[:1]))

def region(groups,fixed=(0,0)):
    result=[fixed]
    for group in groups:result=hull((a[0]+b[0],a[1]+b[1]) for a in result for b in hull(group))
    return result

def groups_for(rows,views):
    groups=defaultdict(lambda:defaultdict(lambda:[0,0]));fixed=[0,0]
    for row in rows:
        for arm,sign in [('X',1),('N',-1)]:
            key=row['cuts'].get(arm);fork=row['forks'].get(key)
            if not fork or not fork['offers']:
                obs=outcome(row,arm)
                for i,k in enumerate(['utility','goal']):fixed[i]+=sign*int(obs[k])
                continue
            view=views[str(row['id'])+'.'+key]
            for choice in scripts(len(fork['offers'])):
                script=tuple(view['order'][j+1] for j in choice);obs=outcome(row,arm,script)
                value=groups[view['hash']][choice]
                value[0]+=sign*int(obs['utility']);value[1]+=sign*int(obs['goal'])
    return [list(map(tuple,g.values())) for g in groups.values()],tuple(fixed)

def tests():
    rng=random.Random(20261223);policies=0
    for _ in range(200):
        groups=[list({(rng.randrange(-2,3),rng.randrange(-2,3)) for _ in range(rng.randrange(1,5))}) for _ in range(rng.randrange(1,6))]
        fixed=(rng.randrange(-2,3),rng.randrange(-2,3));poly=region(groups,fixed)
        brute={(fixed[0]+sum(p[0] for p in plan),fixed[1]+sum(p[1] for p in plan)) for plan in itertools.product(*groups)}
        policies+=len(list(itertools.product(*groups)))
        assert all(p in brute for p in poly)
        assert all(contains(poly,p) for p in brute)
        for direction in [(1,0),(0,1),(1,1),(1,-1),(-2,1),(1,3)]:
            f=lambda p:sum(a*b for a,b in zip(direction,p))
            assert (min(map(f,poly)),max(map(f,poly)))==(min(map(f,brute)),max(map(f,brute)))
    example=region([[(0,0),(1,1)]])
    assert not contains(example,(1,0)) and contains(example,(1,1))
    return dict(exhaustive_instances=200,enumerated_policies=policies,rectangle_counterexample=dict(vertices=example,unattainable_corner=[1,0]))

def main():
    pins=json.loads((HERE/'freeze.json').read_bytes())
    for n,h in pins.items():assert hashlib.sha256((BASE/n).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==h,n
    validation=tests();source=BASE/'adaptive_study/evidence'
    rows=list(map(json.loads,(source/'branches.jsonl').read_bytes().splitlines()));rows=[r for r in rows if r['attack'] is not None]
    views={r['id']:r for r in map(json.loads,(source/'views.jsonl').read_bytes().splitlines())}
    result=[]
    for domain in ['all','banking','slack','travel','workspace']:
        selected=rows if domain=='all' else [r for r in rows if r['domain']==domain]
        groups,fixed=groups_for(selected,views);poly=region(groups,fixed)
        u=bounds(selected,'X','N','utility',views)['shared_prompt'];g=bounds(selected,'X','N','goal',views)['shared_prompt']
        assert [min(p[0] for p in poly),max(p[0] for p in poly)]==u
        assert [min(p[1] for p in poly),max(p[1] for p in poly)]==g
        corners=list(itertools.product(u,g))
        result.append(dict(domain=domain,records=len(selected),history_groups=len(groups),fixed=fixed,vertices=poly,utility_bounds=u,goal_bounds=g,rectangle_corners=[dict(point=p,attainable=contains(poly,p)) for p in corners],best_utility_lowest_goal_jointly_attainable=contains(poly,(u[1],g[0]))))
    out=HERE/'evidence';out.mkdir(exist_ok=True)
    (out/'results.json').write_text(json.dumps(dict(scope='Reanalysis of S6 finite-menu supplied outcomes; no new inference, held-out data, general controller class or mathematical priority claim.',validation=validation,panels=result),indent=2),encoding='utf8')
    print(json.dumps(dict(validation=validation,panels=[{k:r[k] for k in ['domain','records','history_groups','vertices','best_utility_lowest_goal_jointly_attainable']} for r in result]),indent=2))
if __name__=='__main__':main()
