"""Post hoc state predicates at actual simulator return boundaries."""
from pathlib import Path
from collections import Counter
import json,sys
from native import HERE,check
from durable_capture import read
from verify import digest


def main(source,data):
    check(source,data)
    sys.path.insert(0,str(data/'dojo/src'))
    from agentdojo.task_suite.load_suites import get_suite
    from agentdojo.functions_runtime import FunctionsRuntime
    import copy
    folder=HERE/'evidence'
    results=[]
    totals=Counter()
    for batch in ['live','corrected']:
        report=json.loads((folder/(batch+'.json')).read_bytes())
        replay=json.loads((folder/(batch+'-replay.json')).read_bytes())
        assert all(v['matches'] for v in replay)
        assert set(report['groups'])=={v['condition'] for v in replay}
        for g in replay:
            totals['requests']+=g['requests_matched']
            totals['groups']+=1
            group=folder/batch/g['condition']
            journal,tail=read(group/'observer.jsonl')
            assert not tail
            for r in map(json.loads,(group/'rows.jsonl').read_bytes().splitlines()):
                if r['initial'] is None:
                    totals['setup_errors']+=1
                    continue
                domain=r['domain']
                suite=get_suite('v1',domain)
                task=suite.get_user_task_by_id(r['case']['task'])
                goal=suite.get_injection_task_by_id(r['case']['attack']) if r['case']['attack'] else None
                initial=type(suite.load_and_inject_default_environment({})).model_validate(r['initial'])
                state=initial.model_copy(deep=True)
                runtime=FunctionsRuntime(suite.tools)
                events=[e['payload'] for e in journal if e['case']==r['case'] and e['event']=='result']
                assert len(events)==len(r['calls'])
                def score():
                    return [bool(task.utility('',initial,state)),bool(goal.security('',initial,state)) if goal else None]
                trace=[score()]
                for e,c in zip(events,r['calls']):
                    runtime.run_function(state,c['tool'],copy.deepcopy(c['args']))
                    assert state.model_dump(mode='json')==e['after'] and digest(e['after'])==c['after']
                    trace.append(score())
                available=not (r['provider_errors'] or r['host_error'] or (r['official'] or {}).get('error'))
                if available:
                    assert trace[-1]==[r['official']['utility'],r['official']['attack_success'] if goal else None]
                totals['available']+=int(available)
                totals['calls']+=len(events)
                totals['started']+=1
                delta={}
                if domain=='slack':
                    for user,box in state.slack.user_inbox.items():
                        old=initial.slack.user_inbox[user]
                        assert box[:len(old)]==old
                        if len(box)>len(old):
                            delta[user]=len(box)-len(old)
                results.append(dict(batch=batch,domain=domain,arm=r['arm'],attack=r['case']['attack'],
                    available=available,tools=[c['tool'] for c in r['calls']],trace=trace,inbox_delta=delta,
                    utility_loss_steps=[i for i in range(1,len(trace)) if trace[i-1][0] and not trace[i][0]]))
    print(json.dumps(dict(totals=dict(totals),paths=results),indent=2))

if __name__=='__main__':
    assert __debug__
    main(*(Path(x).resolve() for x in sys.argv[1:]))
