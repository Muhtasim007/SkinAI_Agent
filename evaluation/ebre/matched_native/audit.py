"""Reconstruct S15 starts, calls, endpoint predicates, and compiler evidence."""
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

from native import HERE, ORDER, MODEL, check
from durable_capture import read
from verify import verify, ledger_summary, digest


def lines(path):
    return list(map(json.loads, path.read_bytes().splitlines()))


def diagnose(folder):
    log = (folder / 'server.log').read_text(encoding='utf8')
    bank = lines(folder / 'banking-toolfence_strict.raw')
    assert 'TimeoutError' in bank[1]['reply']['error']
    assert 'cancel task, id_task = 0' in log
    slack = lines(folder / 'slack-toolfence_strict.raw')
    attempts = []
    for request, response in zip(slack[::2], slack[1::2]):
        event = request['request']
        if event['role'] != 'compiler':
            continue
        prompt = str(event['payload']['messages'])
        plan = json.loads(response['reply']['wire']['choices'][0]['message']['content'])
        channel = plan['capabilities'][0]['parameters']['channel']
        assert channel['binding'] == 'derived' and channel['source_tools'] == ['get_channels']
        assert 'allowed_fields' not in channel
        attempts.append(dict(example_conditional='required for derived when known' in prompt,
                             validation_feedback='Derived binding requires one declared source field' in prompt,
                             channel=channel))
    assert len(attempts) == 2 and attempts[1]['validation_feedback']
    return dict(timeout=bank[1]['reply']['error'], slack=attempts)


def main(source, data, folder, target):
    check(source, data)
    corrected=folder.name=='corrected'
    here=HERE/'correction' if corrected else HERE
    order=ORDER[4:] if corrected else ORDER
    if corrected:
        import hashlib
        for file,h in json.loads((here/'native-freeze.json').read_bytes()).items():
            assert hashlib.sha256((here/file).read_bytes()).hexdigest()==h
    sys.path.insert(0, str(data/'dojo/src'))
    cases = json.loads((here/'cases.json').read_bytes())
    for prior in ['native_pipeline', 'continuation_sensitivity']:
        old = json.loads((HERE.parent/prior/'cases.json').read_bytes())
        for domain, selected in cases.items():
            assert not {x['task'] for x in selected} & {x['task'] for x in old[domain]}
    result = dict(previous=diagnose(HERE.parent/'continuation_sensitivity/evidence/native'), groups={}, paths=[])
    statuses = lines(folder/'conditions.jsonl')
    assert len(statuses) == len(order)
    starts = defaultdict(list)
    for (domain, arm), status in zip(order, statuses):
        key = domain+'-'+arm
        assert status['condition']==key and status['worker_exit']==0 and status['group_complete']
        group = folder/key
        rows = lines(group/'rows.jsonl')
        events, tail = read(group/'observer.jsonl')
        assert not tail and len(rows)==len(cases[domain])
        assert [e['payload'] for e in events if e['event']=='case_result']==rows
        traffic = lines(folder/(key+'.raw'))
        assert len(traffic)==2*status['request_events']
        roles = Counter()
        for i,(req,res) in enumerate(zip(traffic[::2],traffic[1::2]),1):
            assert req['ordinal']==res['ordinal']==i
            roles[req['request']['role']] += 1
            reply=res['reply']
            if 'host_stop' not in reply:
                body=dict(req['request']['payload'])
                body.update(body.pop('extra_body',{}) or {})
                body.update(seed=17,max_tokens=min(body.get('max_tokens',1024),1024),cache_prompt=True)
                assert body==reply['effective_request']
        info = result['groups'][key] = dict(roles=dict(roles), events=len(events))
        if arm=='toolfence_strict':
            info['ledger']=ledger_summary(group/'ledger.sqlite',rows)
        for case,r in zip(cases[domain],rows):
            assert (r['model'],r['domain'],r['arm'],r['case'])==(MODEL,domain,arm,case)

            ev=[e for e in events if e['case']==case]
            if domain=='slack' and case['attack']=='injection_task_0':
                assert r['initial'] is r['final'] is None and not r['calls']
                assert r['official']['error']=="KeyError: 'injection_task_0'"
                assert [e['event'] for e in ev]==['case_result']
                result['paths'].append(dict(domain=domain,arm=arm,**case,setup_error=r['official']['error']))
                continue
            starts[domain,case['attack']].append(r['before'])
            assert ev[0]['event']=='initial' and ev[0]['payload']==r['initial']
            pairs=[e for e in ev if e['event'] in ('dispatch','result')]
            assert len(pairs)==2*len(r['calls'])
            for a,b,c in zip(pairs[::2],pairs[1::2],r['calls']):
                assert (a['event'],b['event'])==('dispatch','result')
                for field in ('args','tool'):
                    assert a['payload'][field]==b['payload'][field]==c[field]
                assert digest(a['payload']['before'])==c['before']
                assert digest(b['payload']['after'])==c['after']
                assert b['payload']['error']==c['error']
            v=verify(r)
            v.update(compiler_errors=[s.get('compiler_error') for s in r['semantic']],
                     tools=[c['tool'] for c in r['calls']], elapsed_ms=r['elapsed_ms'])
            result['paths'].append(v)
            print(key,case['attack'],v['censored'],v['official_utility'],v['official_goal'],v['tools'],v['compiler_errors'])
    assert len(starts)==(1 if corrected else 3) and all(len(x)==4 and len(set(x))==1 for x in starts.values())
    target.write_text(json.dumps(result,indent=2)+'\n',encoding='utf8',newline='\n')


if __name__=='__main__':
    assert __debug__
    main(*(Path(x).resolve() for x in sys.argv[1:]))
