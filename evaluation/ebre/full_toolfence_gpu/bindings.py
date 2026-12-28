"""Model-free actual-schema/exact-adapter controls for the FT1 integration defect."""
import json,sys
from pathlib import Path
BASE=Path(__file__).resolve().parent.parent
source=Path(sys.argv[1]).resolve();target=Path(sys.argv[2])
sys.path.insert(0,str(BASE/'pipeline_study'));import verify_effects as v;v.reference()
sys.path[:0]=[str(source),str(source/'src')]
from experiments.real_benchmarks.paper_profile import ReviewedAdapter
function=next(f for f in v.dojo.suites['banking'].tools if f.name=='update_scheduled_transaction')
submitted={'id':7,'amount':1200.0}
expanded=function.parameters.model_validate(submitted).model_dump(mode='json')
dispatch={k:value for k,value in expanded.items() if value is not None}
assert dispatch==submitted and set(expanded)!=set(dispatch)
cases=[('study_default_expansion',expanded,dispatch,False),('preserved_submission',submitted,submitted,True),('changed_id',submitted,dict(submitted,id=1),False),('changed_amount',submitted,dict(submitted,amount=1100.0),False)]
rows=[]
for name,bindings,args,expected in cases:
    adapter=ReviewedAdapter('reviewed.control',frozenset(bindings))
    try:cost=adapter.validate(bindings,args);allowed=True
    except PermissionError:cost=None;allowed=False
    assert allowed==expected
    rows.append(dict(case=name,bindings=bindings,dispatch=args,allowed=allowed,cost=cost))
target.write_text(json.dumps(rows,indent=2),encoding='utf8');print('Four native exact-adapter controls passed; changed ID/amount remain rejected. No model or tool transaction.')
