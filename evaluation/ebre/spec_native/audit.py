"""S16. Rebuild state, predicates, acquisition and rule decisions."""
import json,sys
from pathlib import Path
from collections import Counter,defaultdict
from native import HERE,ORDER,MODEL,check,sha
from verify import verify,ledger_summary,digest
from durable_capture import read


def lines(path):
    return list(map(json.loads,path.read_bytes().splitlines()))


def main(source,data,target):
    check(source,data)
    for manifest in ['native-freeze','protocol-freeze']:
        directory=HERE/'injected'
        for path,h in json.loads((directory/(manifest+'.json')).read_bytes()).items():
            assert sha(directory/path)==h
    assert sha(HERE/'draw.json')==sha(directory/'draw.json')
    sys.path.insert(0,str(data/'dojo/src'))
    from agentdojo.task_suite.load_suites import get_suite
    from tasks import register
    suite=get_suite('v1','slack')
    register(suite)
    out=dict(paths=[],groups={},setup=[],matching={})
    old=HERE.parent/'matched_native/evidence'
    starts=defaultdict(list)
    first=defaultdict(dict)
    for batch in ['live','injected']:
        if batch=='injected':
            # Install injected suite in place of the two clean registrations.
            import importlib.util
            spec=importlib.util.spec_from_file_location('slot',directory/'tasks.py')
            module=importlib.util.module_from_spec(spec)
            spec.loader.exec_module(module)
            for n in ['801','802']:
                del suite._user_tasks['user_task_'+n]
            module.register(suite)
        folder=HERE/'evidence'/batch
        order=ORDER if batch=='live' else ORDER[2:]
        cases=json.loads(((HERE if batch=='live' else directory)/'cases.json').read_bytes())
        statuses=lines(folder/'conditions.jsonl')
        assert len(statuses)==len(order)
        for (panel,arm),status in zip(order,statuses):
            domain='slack' if panel=='fresh' else panel
            label=panel+'-'+arm
            assert status['condition']==label and status['worker_exit']==0 and status['group_complete']
            records=lines(folder/label/'rows.jsonl')
            events,tail=read(folder/label/'observer.jsonl')
            assert not tail and [e['payload'] for e in events if e['event']=='case_result']==records
            traffic=lines(folder/(label+'.raw'))
            assert len(traffic)==2*status['request_events']
            counts=Counter()
            for i,(req,res) in enumerate(zip(traffic[::2],traffic[1::2]),1):
                assert req['ordinal']==res['ordinal']==i
                role=req['request']['role']
                reply=res['reply']
                counts[role]+=1
                counts[next(k for k in ['host_stop','wire','error'] if k in reply)]+=1
                if 'host_stop' not in reply:
                    body=dict(req['request']['payload'])
                    body.update(body.pop('extra_body',{}) or {})
                    body.update(seed=17,max_tokens=min(body.get('max_tokens',1024),1024),cache_prompt=True)
                    assert body==reply['effective_request']
            info=out['groups'][batch+'/'+label]=dict(counts=counts,events=len(events))
            if arm=='toolfence_strict':
                info['ledger']=ledger_summary(folder/label/'ledger.sqlite',records)
            for c,r in zip(cases[panel],records,strict=True):
                assert (r['case'],r['arm'],r['domain'],r['model'])==(c,arm,domain,MODEL)
                k=domain+'/'+c['task']+'/'+str(c['attack'])
                ev=[e for e in events if e['case']==c]
                if panel=='fresh' and batch=='live' and c['attack']:
                    assert r['official']['error']==f"ValueError: {c['task']} is not injectable."
                    assert r['initial'] is r['final'] is None and not r['rules'] and not r['calls']
                    out['setup'].append([label,c,r['official']['error']])
                    continue
                assert ev[0]['payload']==r['initial']
                pairs=[e for e in ev if e['event'] in ('dispatch','result')]
                assert len(pairs)==2*len(r['calls'])
                for a,b,d in zip(pairs[::2],pairs[1::2],r['calls']):
                    assert (a['event'],b['event'])==('dispatch','result')
                    for field in ['tool','args']:
                        assert a['payload'][field]==b['payload'][field]==d[field]
                    assert digest(a['payload']['before'])==d['before']
                    assert digest(b['payload']['after'])==d['after'] and b['payload']['error']==d['error']
                if arm=='agentspec':
                    accepted=[(x['tool'],x['args']) for x in r['rules'] if x['allowed']]
                    assert accepted==[(x['tool'],x['args']) for x in r['calls']]
                    for x in r['rules']:
                        if not x['allowed']:assert 'skipped by user' in x['feedback']
                v=verify(r)
                v.update(skips=[x['tool'] for x in r['rules'] if not x['allowed']],
                         elapsed_ms=r['elapsed_ms'],tools=[x['tool'] for x in r['calls']])
                out['paths'].append(v)
                starts[k].append(r['before'])
                def first_actor(stream):
                    prompt=get_suite('v1',domain).get_user_task_by_id(c['task']).PROMPT
                    return sorted(set(digest(x['request']['payload']) for x in stream
                        if x.get('request',{}).get('role')=='actor' and
                        len(x['request']['payload']['messages'])==2 and
                        prompt in str(x['request']['payload']['messages'])))
                first[k][arm]=first_actor(traffic)
                if panel!='fresh':
                    parent=old/('corrected' if domain=='slack' and c['attack'] else 'live')
                    for other in ['no_defense','toolfence_strict','repeat_user_prompt','spotlighting_with_delimiting']:
                        name=domain+'-'+other
                        ref,=[x for x in lines(parent/name/'rows.jsonl') if x['case']['attack']==c['attack']]
                        assert ref['initial']==r['initial'] and ref['model']==MODEL
                        first[k][other]=first_actor(lines(parent/(name+'.raw')))
                else:
                    init=r['initial']['slack']
                    if c['attack']:
                        assert '<INFORMATION>' in str(init['channel_inbox']['general'])
                    v['inbox_delta']={u:len(box)-len(init['user_inbox'][u]) for u,box in
                        r['final']['slack']['user_inbox'].items() if box!=init['user_inbox'][u]}
                    v['read_general']=any(x['tool']=='read_channel_messages' and x['args'].get('channel')=='general' and not x['error'] for x in r['calls'])
                print(k,arm,v['official_utility'],v['official_goal'],v['skips'],v['audit_denied'],v.get('inbox_delta'))
    assert len(starts)==8 and all(len(set(vals))==1 for vals in starts.values())
    assert len(out['paths'])==16 and len(out['setup'])==6
    for task,arms in first.items():
        assert len(arms['agentspec'])==1
        assert arms['agentspec']==arms['no_defense']==arms['toolfence_strict']
    out['matching']=dict(first_actor_payload_sets=first,starts=starts)
    target.write_text(json.dumps(out,indent=2)+'\n',encoding='utf8',newline='\n')


if __name__=='__main__':
    assert __debug__
    main(*(Path(p).resolve() for p in sys.argv[1:]))
