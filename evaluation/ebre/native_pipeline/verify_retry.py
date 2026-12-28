"""Direct R1 state/binding reconstruction; never overwrite primary NP1 data."""
import argparse,copy,json,sys
from pathlib import Path
from verify import verify,ledger_summary
HERE=Path(__file__).resolve().parent
def main(folder,data,target):
    sys.path.insert(0,str(data/'dojo/src'))
    from agentdojo.task_suite.load_suites import get_suite
    def offline(event,args):
        if event in ['socket.connect','socket.getaddrinfo','socket.sendto','subprocess.Popen','os.system']:raise RuntimeError('Offline R1 verifier')
    sys.addaudithook(offline)
    raw=list(map(json.loads,(folder/'Qwen3-8B.jsonl').read_bytes().splitlines()));cases=json.loads((HERE/'cases.json').read_bytes())
    expected=[(d,c) for d in ['banking','slack'] for c in cases[d]];assert len(raw)==len(expected)==8
    for r,(domain,case) in zip(raw,expected):assert r['model']=='Qwen3-8B' and r['arm']=='toolfence_strict' and r['domain']==domain and r['case']==case
    rows=[verify(r) for r in raw]
    ledgers=[dict(group='Qwen3-8B-toolfence_strict-'+d,**ledger_summary(folder/('Qwen3-8B-toolfence_strict-'+d)/'ledger.sqlite',[r for r in raw if r['domain']==d])) for d in ['banking','slack']]
    has_calls=next((r for r in raw if r['calls']),None);base=has_calls or raw[0];rejected=0;fields=['before','after','final']+(['calls'] if has_calls else [])
    for field in fields:
        bad=copy.deepcopy(base)
        if field in ['before','after']:bad[field]='0'*64
        elif field=='final':bad[field]={}
        else:bad['calls'][0]['after']='0'*64
        try:verify(bad)
        except (AssertionError,ValueError,KeyError):rejected+=1
        else:raise AssertionError('R1 corruption accepted: '+field)
    assert rejected==len(fields)
    target.write_text(json.dumps(dict(rows=rows,ledgers=ledgers,corruptions_rejected=rejected,call_corruption_applicable=has_calls is not None),indent=2),encoding='utf8')
    print('R1:',len(rows),'conditions;',sum(r['calls'] for r in rows),'actual invocations;',rejected,'corruptions rejected')
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('folder',type=Path);p.add_argument('data',type=Path);p.add_argument('target',type=Path);a=p.parse_args();main(*[x.resolve() for x in [a.folder,a.data,a.target]])
