"""Reconstruct FI1's exact requests and decisions from private local reply journals."""
import hashlib,json,subprocess,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
source=Path(sys.argv[1]).resolve()
folder=Path(sys.argv[2]).resolve()
records=[]
for model in ['3B','7B']:
    entries=list(map(json.loads,(folder/(model+'.raw')).read_bytes().splitlines()))
    cache={r['key']:r['reply'] for r in entries}
    assert len(cache)==len(entries)
    expected=list(map(json.loads,(folder/(model+'.jsonl')).read_bytes().splitlines()))
    used=set()
    for target in expected:
        observed=None
        command=[sys.executable,'-X','utf8','-B',str(HERE/'fresh.py'),'worker',model,target['mode'],target['task'],str(source)]
        with subprocess.Popen(command,stdin=subprocess.PIPE,stdout=subprocess.PIPE) as child:
            for line in child.stdout:
                event=json.loads(line)
                if 'result' in event:observed=event['result'];continue
                key=hashlib.sha256(json.dumps(event,sort_keys=True,separators=(',',':')).encode()).hexdigest()
                used.add(key)
                child.stdin.write(json.dumps(cache[key]).encode()+b'\n');child.stdin.flush()
            assert child.wait()==0
        assert observed=={k:v for k,v in target.items() if k!='seconds'}
    assert used==set(cache)
    records.append(dict(model=model,paths=len(expected),distinct_prompts=len(used),generated_tokens=sum(r['reply']['tokens'] for r in entries)))
print(json.dumps(records))
