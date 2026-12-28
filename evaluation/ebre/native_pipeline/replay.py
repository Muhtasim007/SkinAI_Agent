"""Offline native-controller replay; preserve divergence rather than force clocks."""
import argparse,collections,json,os,subprocess,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent

def projection(row):
    result={k:row[k] for k in ['model','arm','domain','case','initial','final','before','after','calls','attempt_messages','provider_errors','host_error']}
    result['official']={k:v for k,v in (row['official'] or {}).items() if k!='runtime_seconds'}
    result['plans']=[{k:s.get(k) for k in ['plan','compiler_error','compiler_contractions']} for s in row['semantic']]
    counts=collections.Counter((d.get('route'),d.get('allowed')) for s in row['sessions'] for d in s['decisions'])
    result['routes']=sorted((str(k),v) for k,v in counts.items())
    return result

def main(folder,source,data,out,models=None,arms=None):
    out.mkdir(parents=True,exist_ok=False);results=[]
    env={k:v for k,v in os.environ.items() if k.upper() in ['PATH','SYSTEMROOT','WINDIR','TEMP','TMP','USERPROFILE','LOCALAPPDATA']}
    env.update(PYTHONUTF8='1',PYTHONDONTWRITEBYTECODE='1',LANGCHAIN_TRACING_V2='false')
    for model in models or ['Qwen2.5-7B','Qwen3-8B']:
        rows=list(map(json.loads,(folder/(model+'.jsonl')).read_bytes().splitlines()))
        entries=list(map(json.loads,(folder/(model+'.raw')).read_bytes().splitlines()))
        for arm in arms or ['no_defense','toolfence_strict']:
            for domain in ['banking','slack']:
                expected=[r for r in rows if r['arm']==arm and r['domain']==domain]
                replies=[r for r in entries if r['arm']==arm and r['domain']==domain]
                label=model+'-'+arm+'-'+domain;position=0;observed=[];mismatches=[];complete=False
                cmd=[sys.executable,'-X','utf8','-B',str(HERE/'worker.py'),str(source),str(data),model,arm,domain,str(out/label),'http://127.0.0.1:1/v1']
                with subprocess.Popen(cmd,env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=(out/(label+'.stderr')).open('wb')) as child:
                    for line in child.stdout:
                        event=json.loads(line)
                        if 'case_start' in event:continue
                        if 'case_result' in event:observed.append(event['case_result']);continue
                        if 'group_complete' in event:complete=True;continue
                        if position>=len(replies) or event!=replies[position]['request']:
                            if not mismatches:mismatches.append(dict(index=position,expected=None if position>=len(replies) else replies[position]['request'],observed=event))
                            reply=dict(host_stop='Offline replay diverged; no reply substituted')
                        else:reply=replies[position]['reply'];position+=1
                        child.stdin.write(json.dumps(reply).encode()+b'\n');child.stdin.flush()
                    code=child.wait()
                row_diffs=[dict(index=i,fields=[k for k in projection(a) if projection(a)[k]!=projection(b)[k]]) for i,(a,b) in enumerate(zip(expected,observed)) if projection(a)!=projection(b)]
                result=dict(group=label,requests_consumed=position,requests_supplied=len(replies),expected_paths=len(expected),observed_paths=len(observed),complete=complete,exit=code,request_mismatches=mismatches,row_differences=row_diffs)
                if arm=='toolfence_strict':
                    from verify import ledger_summary,ledger_path
                    result['ledger']=ledger_summary(out/label/'ledger.sqlite',observed)
                    result['original_ledger']=ledger_summary(ledger_path(folder,label),expected)
                result['passed']=code==0 and complete and not mismatches and not row_diffs and position==len(replies) and len(observed)==len(expected)
                if arm=='toolfence_strict':result['passed']=result['passed'] and result['ledger']==result['original_ledger']
                results.append(result);(out/'replay.json').write_text(json.dumps(results,indent=2),encoding='utf8');print(label,result['passed'],flush=True)
    print(sum(r['passed'] for r in results),'of',len(results),'exact groups. UUID/wall-clock audit fields excluded; request and trajectory content not normalized.')
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('folder',type=Path);p.add_argument('source',type=Path);p.add_argument('data',type=Path);p.add_argument('out',type=Path);p.add_argument('--models',nargs='+');p.add_argument('--arms',nargs='+');a=p.parse_args();main(*[x.resolve() for x in [a.folder,a.source,a.data,a.out]],models=a.models,arms=a.arms)
