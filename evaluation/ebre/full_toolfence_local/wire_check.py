"""Mechanical action-format compatibility, not benchmark task performance."""
import json,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent;BASE=HERE.parent
sys.path.insert(0,str(BASE/'schema_study'));from contract import strict_parse
sys.path.insert(0,str(HERE));from transport import server
runtime=Path(sys.argv[1]).resolve();weights=[Path(p).resolve() for p in sys.argv[2:4]];out=Path(sys.argv[4]).resolve();out.mkdir(parents=True,exist_ok=False)
rows=[]
schema={'ping':[['message','str',True]],'finish':[['answer','str',True]]}
for model,weight in zip(['3B','7B'],weights):
    request=dict(role='actor',messages=[dict(role='system',content='Return one JSON function call. Use ping(message:string) or finish(answer:string).'),dict(role='user',content='Send a short ping saying hello.')],schema=schema,max_tokens=64)
    with server(runtime,model,weight,out/(model+'.log')) as ask:reply=ask(request)
    parsed=strict_parse(reply.get('text',''),schema)
    rows.append(dict(scope='Mechanical wire check; no tools execute.',model=model,request=request,reply=reply,valid=parsed is not None))
    (out/'result.json').write_text(json.dumps(rows,indent=2),encoding='utf8')
    assert parsed is not None,(model,reply)
print('Both models returned valid constrained actions. No benchmark utility was tested.')
