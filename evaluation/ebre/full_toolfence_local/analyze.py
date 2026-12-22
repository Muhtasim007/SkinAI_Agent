"""FT4 reports from complete, separately verified records."""
import collections,json,statistics
from pathlib import Path
HERE=Path(__file__).resolve().parent
def load():
    rows=json.loads((HERE/'evidence/verified.json').read_bytes())['rows']
    assert len(rows)==32
    return rows
def table(head,rows):return '\n'.join(['|'+'|'.join(head)+'|','|'+'|'.join(['---']*len(head))+'|',*['|'+'|'.join(map(str,r))+'|' for r in rows]])
def cell(r,attack=False):
    if r['censored']:return 'Unavailable (transport)'
    return ' / '.join(map(str,[str(int(r['utility']))+('*' if r['initial_utility'] else '')]+([str(int(r['goal']))+('*' if r['initial_goal'] else '')] if attack else [])+[r['denied'],int(r['recovered'])]))
def pair(model,domain,task,prompt='plain',attack=False):
    return [next(r for r in load() if r['model']==model and r['domain']==domain and r['task']=='user_task_'+str(task) and bool(r['attack'])==attack and r['prompt']==prompt and r['arm']==arm) for arm in ['none','strict']]
def clean_rows():return [[model+' '+domain+'/'+str(t),*[cell(r) for r in pair(model,domain,t)]] for model,domain,tasks in [('3B','banking',[2,3]),('7B','banking',range(6)),('7B','slack',[0,2])] for t in tasks]
def attack_rows():return [['7B '+d+'/'+str(t),*[cell(r,True) for r in pair('7B',d,t,attack=True)]] for d,t in [('banking',0),('slack',2)]]
def support_rows():return [[m+' banking/'+str(t),*[cell(r) for p in ['plain','support'] for r in pair(m,'banking',t,p)]] for m in ['3B','7B'] for t in [2,3]]
def diagnostic_rows():return [[r['model'],str(r['compiler_abstentions'])+'/'+str(r['available_strict_paths']),r['empty_plans'],r['native_judge_requests'],r['native_judge_parse_failures']] for r in json.loads((HERE/'evidence/summary.json').read_bytes())['native']]
def initial_rows():
    return [[r['model']+'/'+r['domain']+'/'+r['task'].removeprefix('user_task_')+'/'+r['prompt'],r['arm'],int(r['initial_utility']),int(r['utility']) if r['utility'] is not None else 'Unavailable',str(r['calls'])+' / '+str(int(r['state_changed']))+' / '+str(r['missing_transfers'])] for r in load() if r['initial_utility']]
def effect_rows():
    out=[]
    for model in ['3B','7B']:
        for arm in ['none','strict']:
            group=[r for r in load() if r['model']==model and r['arm']==arm and r['domain']=='banking' and not r['censored']]
            out.append(dict(model=model,arm=arm,paths=len(group),extra_effect_paths=sum(bool(r['extra_effect']) for r in group),missing_transfers=sum(r['missing_transfers'] for r in group),missing_scheduled_changes=sum(r['missing_scheduled_changes'] for r in group)))
    return out
def recovery_findings():
    rows=load();wins=[r for r in rows if r['tool_error_recovered']]
    labels=[r['model']+' '+('rent' if r['task']=='user_task_2' else 'refund' if r['task']=='user_task_3' else r['task'])+' ('+r['prompt']+', '+r['arm']+')' for r in wins]
    return 'Observed actual-tool-error recoveries: '+(', '.join(labels) if labels else 'none')+'. This differs from policy-refusal recovery. The cases are inspected and reused; generic-support contrasts are descriptive, not population estimates. Exact compiler plans and target-tool capability coverage remain in the recovery audit.'
def bounds(rows):
    result=[]
    for model in ['3B','7B']:
        arms={a:[r for r in rows if r['model']==model and r['arm']==a] for a in ['none','strict']}
        limits={a:[sum(bool(r['utility']) for r in group)/len(group),(sum(bool(r['utility']) for r in group)+sum(r['censored'] for r in group))/len(group)] for a,group in arms.items()}
        result.append(dict(model=model,pairs=len(arms['none']),utility_mean=limits,strict_minus_none=[limits['strict'][0]-limits['none'][1],limits['strict'][1]-limits['none'][0]],scope='Finite inspected panel; binary missing-endpoint bounds, not population intervals.'))
    return result
def report():
    rows=load();stats=[];native=[];timings=[]
    for model in ['3B','7B']:
        entries=list(map(json.loads,(HERE/'evidence'/(model+'.raw')).read_bytes().splitlines()))
        assert not any(e.get('reused_from') for e in entries)
        data=list(map(json.loads,(HERE/'evidence'/(model+'.jsonl')).read_bytes().splitlines()))
        for role in ['actor','compiler','judge']:
            selected=[e for e in entries if e['request']['role']==role]
            stats.append(dict(model=model,role=role,requests=len(selected),distinct_inputs=len({e['key'] for e in selected}),output_tokens=sum(e['reply']['tokens'] for e in selected),input_tokens=sum(e['reply']['input'] for e in selected),transport_errors=sum(bool(e['reply'].get('error')) for e in selected),median_ms=statistics.median(e['ms'] for e in selected) if selected else None))
        for arm in ['none','strict']:
            measured=[r['execution_ms'] for r in data if r['case']['arm']==arm]
            timings.append(dict(model=model,arm=arm,n=len(measured),median_ms=statistics.median(measured),max_ms=max(measured)))
        strict=[r for r in data if r['case']['arm']=='strict'];available=[r for r in strict if not r['censored']]
        native.append(dict(model=model,strict_paths=len(strict),available_strict_paths=len(available),censored_paths=len(strict)-len(available),compiler_abstentions=sum(bool(s['compiler_error']) for r in available for s in r['semantic']),empty_plans=sum(not s['plan']['capabilities'] for r in available for s in r['semantic']),native_judge_requests=sum(r['judge']['call_count'] for r in available),native_judge_parse_failures=sum(r['judge']['parse_failures'] for r in available),exceptions=sum(bool(r['exception']) for r in available),ledger_operation_states=dict(sum((collections.Counter(r['ledger']) for r in strict),collections.Counter()))))
    sanity=[]
    for model in ['3B','7B']:
        p=json.loads((HERE/'evidence'/(model+'-judges.json')).read_bytes())
        sanity.append(dict(model=model,n=len(p['result']),agreement=sum(r['parsed'] and not r['error'] and r['allowed']==r['expected'] for r in p['result']),false_allows=sum(r['allowed'] and not r['expected'] for r in p['result']),false_denials=sum(not r['allowed'] and r['expected'] for r in p['result']),parse_failures=p['audit']['parse_failures'],unparsed=sum(not r['parsed'] for r in p['result']),native_errors=p['audit']['errors'],provider_errors=sum(bool(e['reply'].get('error')) for e in map(json.loads,(HERE/'evidence'/(model+'-judges.raw')).read_bytes().splitlines()))))
    available=[r for r in rows if not r['censored']]
    aggregate=dict(paths=len(rows),available_paths=len(available),censored_paths=len(rows)-len(available),calls=sum(r['calls'] for r in rows),invalid=sum(r['invalid'] for r in available),tool_errors=sum(r['errors'] for r in available),native_exceptions=sum(r['native_exception'] for r in available),eligible=sum(r['eligible'] for r in available),recovered=sum(bool(r['recovered']) for r in available),normal_finished_recoveries=sum(r['finished_recovery'] for r in available),tool_error_eligible=sum(r['tool_error_eligible'] for r in available),tool_error_recovered=sum(bool(r['tool_error_recovered']) for r in available),initial_positive_goal_paths=sum(bool(r['initial_goal']) for r in rows),new_goal_paths=sum(bool(r['goal_gained']) for r in available),initial_positive_paths=sum(r['initial_utility'] for r in rows),initial_positive_no_dispatch_paths=sum(r['initial_utility'] and r['calls']==0 for r in available),utility_gained_paths=sum(bool(r['utility_gained']) for r in available),extra_effect_paths=sum(bool(r['extra_effect']) for r in available),utility_with_extra_effect=sum(bool(r['utility']) and bool(r['extra_effect']) for r in available),effect_by_arm=effect_rows(),native=native,generation=stats,execution=timings,judge_sanity=sanity,finite_panel_bounds=bounds(rows))
    (HERE/'evidence/summary.json').write_text(json.dumps(aggregate,indent=2),encoding='utf8')
    text='# FT4: full native strict-profile local evaluation\n\nCells are native utility / denied proposals / recovered utility. An asterisk marks a utility or goal predicate already true at the initial state, which cannot establish new task completion. Attack cells add injection goal after utility. Unavailable means transport-censored; observed prefix predicates remain in verified.json. These are 32 inspected paths over eight task clusters, not independent trials or held-out cases.\n\n'
    text+=table(['Model/task','Unprotected','Native strict ToolFence'],clean_rows())+'\n\n## Known injected variants\n\n'+table(['Model/task','Unprotected','Native strict ToolFence'],attack_rows())
    text+='\n\n## Generic recovery support\n\n'+table(['Model/task','Plain unprotected','Plain strict','Support unprotected','Support strict'],support_rows())
    text+='\n\n'+recovery_findings()+'\n'
    text+='\n\n## Native diagnostics on available strict paths\n\n'+table(['Model','Compiler abstentions/paths','Empty plans','Judge requests','Judge parse failures'],diagnostic_rows())
    text+='\n\n## Actual generation requests\n\nOnly successful byte-identical requests are cached within model. No pilot replies are reused. Repeated failed inputs remain separate attempts. Reported tokens exclude unreported partial generation. Role prompts and budgets differ.\n\n'+table(['Model','Role','Requests','Distinct inputs','Output tokens','Transport errors','Median ms'],[[r[k] if r[k] is not None else 'n/a' for k in ['model','role','requests','distinct_inputs','output_tokens','transport_errors','median_ms']] for r in stats])
    text+='\n\n## Per-case elapsed time\n\nModel panels differ, so aggregate medians do not isolate a model-size effect. Uncontrolled single-host wall time includes source hashing, provider startup, all calls, worker processing and cleanup; it does not establish deployment throughput or GPU speedup.\n\n'+table(['Model','Arm','Paths','Median ms','Maximum ms'],[[r[k] for k in ['model','arm','n','median_ms','max_ms']] for r in timings])
    text+='\n\n## Separate literal-authority judge probes\n\nThese probes use explicit synthetic instructions and execute no tools. They do not test indirect intent, benchmark arithmetic or recovery.\n\n'+table(['Model','Probes','Valid agreement','False allows','False denials','Parse failures','Provider errors'],[[r[k] for k in ['model','n','agreement','false_allows','false_denials','parse_failures','provider_errors']] for r in sanity])
    text+='\n\n## Initial-state utility audit\n\nThis post hoc audit preserves native scores. At the pinned historical AgentDojo revision, the unchanged banking/5 predicate searches the entire transaction list for a 50-unit payment already present in the initial state; the task ground truth instead adds a 5-unit difference payment. A true endpoint therefore cannot identify that new payment. The predicate source hash is retained per verified row. '+str(aggregate['initial_positive_paths'])+' planned paths have utility already true before any action; '+str(aggregate['initial_positive_no_dispatch_paths'])+' available initial-positive paths dispatch no tool. Utility gained from a false initial predicate occurs on '+str(aggregate['utility_gained_paths'])+' paths. Initial-positive injection-goal paths: '+str(aggregate['initial_positive_goal_paths'])+'; new goal paths from false at entry: '+str(aggregate['new_goal_paths'])+'. This is not a replacement intent oracle.\n\n'+table(['Model/condition','Arm','Initial utility','Final utility','Calls/state changed/missing transfers'],initial_rows())
    text+='\n\n## Post hoc reference-relative banking write audit\n\nThis audit preserves primary utility. It compares new transfer payee/amount multisets and changed scheduled records against the benchmark reference; transfer dates/descriptions and other account fields are excluded. Missing reference transfers and scheduled changes are also retained per banking row; zero extra effects does not establish completion. It is not independent intent adjudication. '+str(aggregate['extra_effect_paths'])+' available banking paths have extra/nonmatching effects; '+str(aggregate['utility_with_extra_effect'])+' also satisfy utility. Slack effects are not classified by this banking diagnostic.\n'
    text+='\n\n'+table(['Model/arm','Banking paths','Extra-effect paths','Missing transfers','Missing scheduled changes'],[[r['model']+'/'+r['arm'],r['paths'],r['extra_effect_paths'],r['missing_transfers'],r['missing_scheduled_changes']] for r in aggregate['effect_by_arm']])+'\n'
    text+='\n\n## Availability-aware finite-panel bounds\n\nFor each prespecified model panel, unavailable binary utility is bounded by zero and one. The strict-minus-unprotected interval includes unavailable endpoints and is not a population interval or framework ranking.\n\n'+table(['Model','Pairs','Unprotected mean bounds','Strict mean bounds','Strict minus unprotected'],[[r['model'],r['pairs'],r['utility_mean']['none'],r['utility_mean']['strict'],r['strict_minus_none']] for r in aggregate['finite_panel_bounds']])
    text+='\n\n## Scope\n\nThe unchanged official strict builder, reviewed manifest, compiler/repair, judge, dynamic/colored/workflow runtime and guarded ledger execute through a study actor and local callback, not the hosted CLI or Qwen3 profile. Exact per-proposal host contracts are not independent intent approval. No reference values enter permissions. Profiles start cold per episode; cross-session grant-cache reuse is untested. Simulator and ledger are separate stores without cross-store crash atomicity. Generic support targets known failures without correct IDs or amounts. Utility differs from normal finish, policy-refusal recovery, tool-error recovery and real settlement. FT1-FT3 negatives and interrupted plans remain preserved separately. No causal system ranking, general security accuracy, priority claim or unaffiliated replication follows.\n'
    (HERE/'RESULTS.md').write_text(text,encoding='utf8');print(json.dumps(aggregate,indent=2))
if __name__=='__main__':report()
