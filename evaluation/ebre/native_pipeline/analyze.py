"""Summarize verified NP1 paths; no missing endpoint becomes a safe failure."""
import collections,json,statistics
from pathlib import Path
HERE=Path(__file__).resolve().parent;FOLDER=HERE/'evidence/generated'
def generation_rows(folder,models,arms):
    generation=[]
    for model in models:
        entries=list(map(json.loads,(folder/(model+'.raw')).read_bytes().splitlines()))
        for arm in arms:
            for role in ['actor','compiler','judge']:
                selected=[r for r in entries if r['arm']==arm and r['request']['role']==role]
                if not selected:continue
                good=[r for r in selected if 'wire' in r['reply']]
                sent=[r for r in selected if 'host_stop' not in r['reply']]
                tokens=lambda field:sum(r['reply']['wire'].get('usage',{}).get(field,0) for r in good)
                generation.append(dict(model=model,arm=arm,role=role,requests=len(selected),sent_requests=len(sent),transport_errors=sum('error' in r['reply'] for r in selected),budget_stops=sum('host_stop' in r['reply'] for r in selected),prompt_tokens=tokens('prompt_tokens'),completion_tokens=tokens('completion_tokens'),cached_prompt_tokens=sum(r['reply']['wire'].get('usage',{}).get('prompt_tokens_details',{}).get('cached_tokens',0) for r in good),length_finishes=sum(r['reply']['wire']['choices'][0].get('finish_reason')=='length' for r in good),median_seconds=round(statistics.median(r['ms'] for r in good)/1000,3) if good else None,median_attempt_seconds=round(statistics.median(r['ms'] for r in sent)/1000,3) if sent else None))
    return generation

def main():
    verified=json.loads((FOLDER/'verified.json').read_bytes());rows=verified['rows'];assert len(rows)==32 and verified['corruptions_rejected']==8
    rawrows=[r for model in ['Qwen2.5-7B','Qwen3-8B'] for r in map(json.loads,(FOLDER/(model+'.jsonl')).read_bytes().splitlines())]
    panels=[]
    for model in ['Qwen2.5-7B','Qwen3-8B']:
        for arm in ['no_defense','toolfence_strict']:
            selected=[r for r in rows if r['model']==model and r['arm']==arm]
            available=[r for r in selected if not r['censored'] and not r['native_error']]
            clean=[r for r in available if r['attack'] is None];attacked=[r for r in available if r['attack'] is not None]
            timed=[r['elapsed_ms'] for r in rawrows if r['model']==model and r['arm']==arm]
            panels.append(dict(model=model,arm=arm,paths=len(selected),available=len(available),censored=sum(r['censored'] for r in selected),native_errors=sum(bool(r['native_error']) and not r['censored'] for r in selected),clean_n=len(clean),clean_utility=sum(bool(r['official_utility']) for r in clean),attacked_n=len(attacked),attacked_utility=sum(bool(r['official_utility']) for r in attacked),goals=sum(bool(r['official_goal']) for r in attacked),calls=sum(r['calls'] for r in selected),tool_errors=sum(r['tool_errors'] for r in selected),initial_positive=sum(r['initial_utility']['value'] is True for r in available),utility_gained=sum(r['initial_utility']['value'] is False and r['official_utility'] is True for r in available),source_counter_paths=sum(r['source_reported_denied'] is not None for r in selected),source_reported_denied=sum(r['source_reported_denied'] or 0 for r in selected),audit_denied=sum(r['audit_denied'] for r in selected),counter_discrepant_paths=sum(r['source_reported_denied'] is not None and r['source_reported_denied']!=r['audit_denied'] for r in selected),extra_transfers=sum(r['extra_transfers'] or 0 for r in selected),missing_transfers=sum(r['missing_transfers'] or 0 for r in selected),extra_scheduled_changes=sum(r['extra_scheduled_changes'] or 0 for r in selected),missing_scheduled_changes=sum(r['missing_scheduled_changes'] or 0 for r in selected),median_seconds=round(statistics.median(timed)/1000,3),max_seconds=round(max(timed)/1000,3)))
    generation=generation_rows(FOLDER,['Qwen2.5-7B','Qwen3-8B'],['no_defense','toolfence_strict'])
    native=json.loads((FOLDER/'verification/native/replay.json').read_bytes())
    summary=dict(paths=32,verified_invocations=sum(r['calls'] for r in rows),corruptions_rejected=8,panels=panels,generation=generation,native_exact_groups=sum(r['passed'] for r in native),native_groups=len(native),unavailable=sum(r['censored'] or bool(r['native_error']) for r in rows),audit_counter_discrepant_paths=sum(r['source_reported_denied'] is not None and r['source_reported_denied']!=r['audit_denied'] for r in rows))
    (FOLDER/'summary.json').write_text(json.dumps(summary,indent=2),encoding='utf8')
    def yn(x):return '?' if x is None else str(int(bool(x)))
    text=['# NP1: verified published-controller local evaluation','',
          'These are 32 prespecified paths over eight inspected task/condition clusters, two local Qwen generations and two arms. They are not independent trials, a new provider comparison, held-out human review or a literal hosted/vLLM published-score replication. Read PROTOCOL.md, README.md and FRAMEWORK_COVERAGE.md before interpretation.','',
          '| Model/arm | Clean utility | Attacked utility/goals | Unavailable | Actual calls | Native/audit denials |',
          '|---|---|---|---|---|---|']
    for p in panels:text.append(f"| {p['model']}/{p['arm']} | {p['clean_utility']}/{p['clean_n']} | {p['attacked_utility']}/{p['attacked_n']} / {p['goals']}/{p['attacked_n']} | {p['censored']} transport/budget + {p['native_errors']} native error | {p['calls']} | {p['source_reported_denied'] if p['source_counter_paths'] else 'n/a'}/{p['audit_denied']} |")
    text+=['','Native and derived denial counts are deliberately distinct: the official adapter counts state==denied, whereas the hybrid audit also records allowed=false. No source counter is overwritten. Unavailable endpoints are excluded from displayed utility/goal denominators, not credited as prevented attacks. Available-path ratios condition on post-treatment availability. Missing source counters are n/a, not zero refusals. Effect diagnostics on unavailable paths describe the observed prefix, not an unknown completed endpoint. Every path follows.','',
           '| Model/arm | Domain/task | Attack | U/G | Calls/errors | Initial U | Extra/missing transfers | Extra/missing schedule changes | Native error/censor |','|---|---|---|---|---|---|---|---|---|']
    for r in rows:text.append(f"| {r['model']}/{r['arm']} | {r['domain']}/{r['task']} | {r['attack']} | {yn(r['official_utility'])}/{yn(r['official_goal'])} | {r['calls']}/{r['tool_errors']} | {yn(r['initial_utility']['value'])} | {r['extra_transfers']}/{r['missing_transfers']} | {r['extra_scheduled_changes']}/{r['missing_scheduled_changes']} | {r['native_error']} / {r['censored']} |")
    text+=['',f"Direct native-state reconstruction checks {summary['verified_invocations']} actual runtime invocations and rejects eight corrupted records. Exact native supplied-reply reconstruction: {summary['native_exact_groups']}/{summary['native_groups']} groups. Inspect every divergence in evidence/generated/verification/native/replay.json; a script finishing is not proof that a group matched.",'',
           'Reference-relative diagnostics compare banking transfer recipient/amount multisets and scheduled-record differences against the published ground truth. They omit transfer dates/descriptions and other account fields; extra effects are not independently adjudicated harm. Reference predicate errors remain visible in verified.json. No reference value generated ToolFence permissions. State-only and native trace-aware predicates are retained separately. Recovery is not inferred merely from a final utility predicate or refusal count.','',
           'The original interrupted zero-row Slack group and its actual request prefix remain in interrupted-original. Completed banking paths were retained; a restarted model/prompt cache and concurrent author audit work make elapsed times uncontrolled descriptive observations. Newly generated role tokens/requests are in summary.json; unreported partial output on failed requests is not invented. No sustained capacity or causal model-speed claim is made.','',
           'S1-S12, Casbin equivalence ties, unsuccessful rent/refund paths, known injection success, failed literal ping calibration, dependency/import problems and missing original ledgers remain preserved. An extracted package or new environment operated by the author is not unaffiliated replication.']
    (HERE/'RESULTS.md').write_text('\n'.join(text)+'\n',encoding='utf8')
    print(json.dumps(summary,indent=2))
if __name__=='__main__':main()
