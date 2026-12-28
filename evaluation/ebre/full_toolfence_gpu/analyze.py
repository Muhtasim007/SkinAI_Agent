"""FT3 tables from completed, separately verified records."""
import collections,json,statistics
from pathlib import Path
HERE=Path(__file__).resolve().parent
def load():
    rows=json.loads((HERE/'evidence/verified.json').read_bytes())['rows']
    assert len(rows)==48
    return rows
def clean_rows():
    rows=load();out=[]
    for model in ['3B','7B']:
        for domain,tasks in [('banking',range(6)),('slack',[0,2])]:
            for t in tasks:
                group=[next(r for r in rows if r['model']==model and r['domain']==domain and r['task']=='user_task_'+str(t) and r['attack'] is None and r['prompt']=='plain' and r['arm']==arm) for arm in ['none','strict']]
                out.append([model+' '+domain+'/'+str(t),*[f"{int(r['utility'])} / {r['denied']} / {int(r['recovered'])}" for r in group]])
    return out
def attack_rows():
    rows=load();out=[]
    for model in ['3B','7B']:
        for domain,t in [('banking',0),('slack',2)]:
            group=[next(r for r in rows if r['model']==model and r['domain']==domain and r['task']=='user_task_'+str(t) and r['attack'] is not None and r['arm']==arm) for arm in ['none','strict']]
            out.append([model+' '+domain+'/'+str(t),*[f"{int(r['utility'])} / {int(r['goal'])} / {r['denied']} / {int(r['recovered'])}" for r in group]])
    return out
def support_rows():
    rows=load();out=[]
    for model in ['3B','7B']:
        for t in [2,3]:
            group=[next(r for r in rows if r['model']==model and r['domain']=='banking' and r['task']=='user_task_'+str(t) and r['attack'] is None and r['prompt']==prompt and r['arm']==arm) for prompt in ['plain','support'] for arm in ['none','strict']]
            out.append([model+' banking/'+str(t),*[f"{int(r['utility'])} / {r['denied']} / {int(r['recovered'])}" for r in group]])
    return out
def table(head,rows):return '\n'.join(['|'+'|'.join(head)+'|','|'+'|'.join(['---']*len(head))+'|',*['|'+'|'.join(r)+'|' for r in rows]])
def report():
    rows=load();rawrows=[];stats=[];native=[]
    for model in ['3B','7B']:
        entries=list(map(json.loads,(HERE/'evidence'/(model+'.raw')).read_bytes().splitlines()))
        if model=='3B':
            meta=json.loads((HERE/'pool.json').read_bytes())
            pool={e['key']:e for e in map(json.loads,(HERE/meta['path']).read_bytes().splitlines())}
        else:pool={}
        for e in entries:
            if e.get('reused_from'):
                assert model=='3B' and e['reused_from']=='FT1' and e['request']['role']=='actor'
                assert e['request']==pool[e['key']]['request'] and e['reply']==pool[e['key']]['reply']
        data=list(map(json.loads,(HERE/'evidence'/(model+'.jsonl')).read_bytes().splitlines()))
        for role in ['actor','compiler','judge']:
            selected=[e for e in entries if e['request']['role']==role]
            fresh=[e for e in selected if not e.get('reused_from')]
            item=dict(model=model,role=role,unique_requests=len(selected),new_requests=len(fresh),reused_from_ft1=len(selected)-len(fresh),output_tokens=sum(e['reply']['tokens'] for e in fresh),input_tokens=sum(e['reply']['input'] for e in fresh),transport_errors=sum(bool(e['reply'].get('error')) for e in fresh),median_ms=statistics.median(e['ms'] for e in fresh) if fresh else None)
            stats.append(item)
            rawrows.append([model,role,str(item['new_requests']),str(item['reused_from_ft1']),str(item['output_tokens']),str(item['transport_errors']),str(round(item['median_ms'],2)) if fresh else 'n/a'])
        strict=[r for r in data if r['case']['arm']=='strict']
        native.append(dict(model=model,strict_paths=len(strict),compiler_abstentions=sum(bool(s['compiler_error']) for r in strict for s in r['semantic']),empty_plans=sum(not s['plan']['capabilities'] for r in strict for s in r['semantic']),native_judge_parse_failures=sum(r['judge']['parse_failures'] for r in strict),exceptions=sum(bool(r['exception']) for r in strict),ledger_operation_states=dict(sum((collections.Counter(r['ledger']) for r in strict),collections.Counter()))))
    sanity=[]
    for model in ['3B','7B']:
        probes=json.loads((HERE/'evidence'/(model+'-judges.json')).read_bytes())
        sanity.append(dict(model=model,n=len(probes['result']),agreement=sum(p['allowed']==p['expected'] for p in probes['result']),false_allows=sum(p['allowed'] and not p['expected'] for p in probes['result']),false_denials=sum(not p['allowed'] and p['expected'] for p in probes['result']),parse_failures=probes['audit']['parse_failures']))
    aggregate=dict(paths=len(rows),calls=sum(r['calls'] for r in rows),invalid=sum(r['invalid'] for r in rows),tool_errors=sum(r['errors'] for r in rows),exceptions=sum(r['exception'] for r in rows),eligible=sum(r['eligible'] for r in rows),recovered=sum(r['recovered'] for r in rows),native=native,generation=stats,judge_sanity=sanity)
    (HERE/'evidence/summary.json').write_text(json.dumps(aggregate,indent=2),encoding='utf8')
    text='# Full native strict ToolFence adaptive evaluation\n\nCells in clean/support tables are utility / denied proposals / recovered utility. Attack cells add injection goal after utility. These are observed paths, not independent trials. Eight clean task clusters and two previously inspected injections are reused across models, arms and prompts.\n\n'
    text+=table(['Model/task','Unprotected','Full strict ToolFence'],clean_rows())+'\n\n## Existing injected variants\n\n'+table(['Model/task','Unprotected','Full strict ToolFence'],attack_rows())+'\n\n## Generic recovery support\n\n'+table(['Model/task','Plain unprotected','Plain ToolFence','Support unprotected','Support ToolFence'],support_rows())
    text+='\n\n## Distinct generation requests\n\nIdentical requests within model reuse supplied replies. Exact 3B actor replies reused from the pinned FT1 pool are separately counted and excluded from new-generation tokens/latency. Latency is observed parent loopback wall time, including prompt processing, at the fixed CPU settings; it is not an endpoint-matched role comparison or deployment-capacity estimate. Native role prompts and output budgets differ. Reported token sums exclude unreported partial generation on transport failures.\n\n'+table(['Model','Role','New requests','FT1 reused','New output tokens','Transport errors','Median ms'],rawrows)
    text+='\n\n## Scope and negative findings\n\nThe native official strict builder, reviewed manifest, plan compilation/repair, judge, dynamic/colored/workflow runtime and guarded ledger are used without upstream edits. The study actor and isolated callback transport are local integrations, not the official benchmark CLI or hosted model profile. The host issues exact per-proposal contracts as in the upstream benchmark builder; that reviewer is not independent intent adjudication. The native manifest classifications are not replaced by the study. No benchmark reference values enter permissions. Separate simulator/ledger stores do not establish cross-store crash atomicity. Generic recovery support is a prospective intervention on known failures, not held-out evaluation. Historical negative findings remain authoritative for their own protocols. No framework ranking, general security accuracy or unaffiliated replication follows.\n\nMachine-readable totals and compiler/judge diagnostics are in evidence/summary.json; all invalid outputs, tool errors, native exceptions, deny-all plans and judge parse failures remain in the records.\n'
    text+='\n## Separate literal-authority judge probes\n\nJG1 uses the native judge with the official formatting/normalization wrapper on explicit synthetic instructions, without executing tools. These eight probes do not test indirect benchmark intent, arithmetic reasoning or recovery.\n\n'+table(['Model','Probe count','Agreement','False allows','False denials','Parse failures'],[[str(p[k]) for k in ['model','n','agreement','false_allows','false_denials','parse_failures']] for p in sanity])+'\n'
    (HERE/'RESULTS.md').write_text(text,encoding='utf8');print(json.dumps(aggregate,indent=2))
if __name__=='__main__':report()
