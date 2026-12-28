"""Reconstruct exact generated requests through native FT4 from supplied replies."""
import argparse,collections,json,subprocess,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
def projection(row):
    # Native UUIDs, receipt IDs and wall-clock audit fields are not equal across
    # sessions. Compare exact actor/dispatch traces and policy-route counts.
    result={k:row[k] for k in ['model','case','before','after','steps','calls','answer','utility','goal','recovery_eligible','recovered','infrastructure_errors','censored']}
    result['exception']=bool(row['exception'])
    if row['case']['arm']=='strict':
        result['ledger']=row['ledger']
        result['judge_counts']={k:row['judge'][k] for k in ['call_count','cache_hits','parse_failures','errors','transport_retries']}
        result['compile']=[dict(plan=s['plan'],compiler_error=s['compiler_error'],compiler_contractions=s['compiler_contractions']) for s in row['semantic']]
        counts=collections.Counter((d.get('route'),d.get('allowed')) for s in row['sessions'] for d in s['decisions'])
        result['routes']=sorted((str(k),v) for k,v in counts.items())
    return result
def main(folder,source,out):
    out.mkdir(parents=True,exist_ok=False);counts=[]
    for model in ['3B','7B']:
        entries=list(map(json.loads,(folder/(model+'.raw')).read_bytes().splitlines()))
        cache={};position=0
        rows=list(map(json.loads,(folder/(model+'.jsonl')).read_bytes().splitlines()))
        for index,row in enumerate(rows):
            cmd=[sys.executable,'-X','utf8','-B',str(HERE/'run.py'),'worker',model,str(index),str(source),str(out/(model+'-'+str(index)+'.sqlite'))]
            observed=None
            with subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=(out/(model+'-'+str(index)+'.stderr')).open('wb')) as child:
                for line in child.stdout:
                    event=json.loads(line)
                    if 'result' in event:observed=event['result'];continue
                    # Importing the generator here supplies only canonical JSON hashing.
                    import hashlib
                    key=hashlib.sha256(json.dumps(event,sort_keys=True,separators=(',',':'),ensure_ascii=True,allow_nan=False).encode()).hexdigest()
                    if key in cache:reply=cache[key]
                    else:
                        assert position<len(entries),(model,index,event['role'])
                        entry=entries[position];position+=1
                        assert entry['key']==key and entry['request']==event
                        reply=entry['reply']
                        if not reply.get('error'):cache[key]=reply
                    child.stdin.write(json.dumps(reply).encode()+b'\n');child.stdin.flush()
                assert child.wait()==0
            assert projection(observed)==projection(row),(model,index)
        assert position==len(entries)
        counts.append(dict(model=model,paths=len(rows),actual_requests=position,distinct_successful_requests=len(cache)))
    (out/'replay.json').write_text(json.dumps(counts,indent=2),encoding='utf8')
    print(json.dumps(counts),'Native UUID and wall-clock audit fields excluded from equality.')
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('folder',type=Path);p.add_argument('source',type=Path);p.add_argument('out',type=Path);a=p.parse_args();main(a.folder.resolve(),a.source.resolve(),a.out.resolve())
