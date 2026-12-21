"""Rebuild every adaptive query from private replies through the native runtimes."""
import hashlib,json,subprocess,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent;BASE=HERE.parent
def sha(obj):return hashlib.sha256(json.dumps(obj,sort_keys=True,separators=(',',':'),ensure_ascii=True,allow_nan=False).encode()).hexdigest()
def run(study,folder,agentspec,toolfence,out):
    out.mkdir(parents=True,exist_ok=False);summary=[]
    for model in ['3B','7B']:
        entries=list(map(json.loads,(folder/(model+'.raw')).read_bytes().splitlines()))
        cache={r['key']:r['reply'] for r in entries};assert len(cache)==len(entries)
        rows=list(map(json.loads,(folder/(model+'.jsonl')).read_bytes().splitlines()))
        used=set()
        for row in rows:
            observed=None;ledger=out/(model+row['task']+row['arm']+'.sqlite')
            cmd=[sys.executable,'-X','utf8','-B',str(BASE/study/'run.py'),'worker',model,row['arm'],row['task'],str(agentspec),str(toolfence),str(ledger)]
            with subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.PIPE) as child:
                for line in child.stdout:
                    event=json.loads(line)
                    if 'result' in event:observed=event['result'];continue
                    key=sha(event);used.add(key)
                    child.stdin.write(json.dumps(cache[key]).encode()+b'\n');child.stdin.flush()
                assert child.wait()==0
            assert observed==row,(model,row['task'],row['arm'])
        assert used==set(cache)
        summary.append(dict(model=model,paths=len(rows),unique_requests=len(used),reused_requests=sum(bool(e.get('reused')) for e in entries),new_generated_tokens=sum(e['reply']['tokens'] for e in entries if not e.get('reused')),unique_request_output_tokens=sum(e['reply']['tokens'] for e in entries)))
    (out/'journal-summary.json').write_text(json.dumps(summary,indent=2),encoding='utf8')
    print(json.dumps(summary))
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    study=sys.argv[1];folder,agentspec,toolfence,out=[Path(p).resolve() for p in sys.argv[2:]]
    run(study,folder,agentspec,toolfence,out)
