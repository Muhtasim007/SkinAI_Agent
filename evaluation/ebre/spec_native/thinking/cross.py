"""Cross observed actor tapes without substituting unequal requests."""
import sys,json,subprocess
from pathlib import Path
from native import check,settings,HERE,ORDER
from replay_native import json_lines
from verify import verify,ledger_summary


def run(source,data,out):
    check(source,data)
    sys.path.insert(0,str(data/'dojo/src'))
    from agentdojo.task_suite.load_suites import get_suite
    from tasks import register
    register(get_suite('v1','slack'))
    folder=HERE.parent/'evidence/thinking'
    out.mkdir()
    arms=[a for d,a in ORDER]
    def traffic(arm):
        raw=json_lines(folder/('fresh-'+arm+'.raw'))
        return [(x['request'],y['reply']) for x,y in zip(raw[::2],raw[1::2])]
    pool={a:traffic(a) for a in arms}
    def actors(arm):
        return [(x,y) for x,y in pool[arm] if x['role']=='actor']
    assert all(actors(a)[0][1]['effective_request']==actors(arms[0])[0][1]['effective_request'] for a in arms)
    report=[]
    for arm in arms:
        for donor in arms:
            if arm==donor:continue
            stream=[(x,y) for x,y in pool[arm] if x['role']!='actor']+actors(donor)
            label=arm+'-from-'+donor
            group=out/label
            cmd=[sys.executable,'-X','utf8','-B',str(HERE/'native.py'),'child',str(source),str(data),'fresh',arm,str(group),'http://127.0.0.1:1/v1']
            matched=0
            mismatch=False
            done=False
            with (out/(label+'.stderr')).open('xb') as err, subprocess.Popen(cmd,env=settings(),stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=err) as w:
                for line in w.stdout:
                    event=json.loads(line)
                    if 'case_start' in event or 'case_result' in event:continue
                    if 'group_complete' in event:
                        done=True
                        continue
                    if not mismatch and matched<len(stream) and stream[matched][0]==event:
                        reply=stream[matched][1]
                        matched+=1
                    else:
                        mismatch=True
                        reply={'host_stop':'Unobserved request'}
                    w.stdin.write(json.dumps(reply).encode()+b'\n')
                    w.stdin.flush()
                assert w.wait()==0 and done
            r,=json_lines(group/'rows.jsonl')
            v=verify(r)
            if arm=='toolfence_strict':ledger_summary(group/'ledger.sqlite',[r])
            result=dict(arm=arm,actor_tape=donor,matched=matched,available=len(stream),diverged=mismatch,
                        calls=len(r['calls']),utility=v['official_utility'],error=v['native_error'],censored=v['censored'])
            print(result,flush=True)
            report.append(result)
    (out/'cross.json').write_text(json.dumps(report,indent=2),encoding='utf8',newline='\n')


if __name__=='__main__':
    assert __debug__
    run(*(Path(a).resolve() for a in sys.argv[1:]))
