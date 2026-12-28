"""Two offline checks of the separately frozen infrastructure follow-up."""
import argparse,hashlib,json,os,sqlite3,subprocess,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent;BASE=HERE.parent;ROOT=BASE.parents[1]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def incomplete(folder,out):
    """Inspect actual pilot bytes only; do not manufacture missing state records."""
    from analyze import generation_rows
    assert not (folder/'status.json').exists() and not (folder/'Qwen3-8B.jsonl').exists()
    observation=json.loads((folder/'interruption.json').read_bytes())
    raw=list(map(json.loads,(folder/'Qwen3-8B.raw').read_bytes().splitlines()))
    assert len(raw)==observation['completed_request_reply_records']==11
    assert all(r['case']['task']=='user_task_2' and r['arm']=='toolfence_strict' and r['domain']=='banking' and 'wire' in r['reply'] for r in raw)
    out.mkdir(parents=True,exist_ok=False)
    capture=dict(captured_request_reply_records=len(raw),original_case_results=0,original_state_snapshots_available=False,missing_completion_status=True,roles={k:sum(r['request']['role']==k for r in raw) for k in ['actor','compiler','judge']},scope='Syntax/hash consistency of captured requests; not native trajectory, model provenance or endpoint verification.')
    ledger=folder/'Qwen3-8B-toolfence_strict-banking/ledger.sqlite'
    with sqlite3.connect(ledger.as_uri()+'?mode=ro',uri=True) as db:
        assert db.execute('PRAGMA integrity_check').fetchall()==[('ok',)]
        counts=dict(db.execute('SELECT state,count(*) FROM operations GROUP BY state'))
        contracts=db.execute('SELECT count(*) FROM contracts').fetchone()[0]
    ledger_record=dict(sqlite_integrity='ok',reported_operation_states=counts,contracts=contracts,scope='Actual retained ledger counts only; not proof of original in-memory effects, receipt authenticity or cross-store atomicity.')
    checks=[]
    for label,record in [('capture-integrity',capture),('ledger-integrity',ledger_record)]:
        log=out/(label+'.txt');log.write_text(json.dumps(record,indent=2),encoding='utf8');checks.append(dict(check=label,exit=0,sha256=sha(log)))
    summary=dict(complete=False,planned_conditions=8,completed_conditions=0,partial_conditions=1,unstarted_conditions=7,completed_request_replies=len(raw),original_state_endpoints_captured=0,original_completion_status_present=False,calls=None,corruptions_rejected=0,native_exact_groups=None,native_groups=0,generation=generation_rows(folder,['Qwen3-8B'],['toolfence_strict']),ledger_reported_operation_states=counts,scope='Interrupted R1 pilot. No task outcome or original state reconstructed; no additional GPU retry.')
    (out/'verification.json').write_text(json.dumps(checks,indent=2),encoding='utf8');(out/'summary.json').write_text(json.dumps(summary,indent=2),encoding='utf8')
    if out.resolve()!=(folder/'verification').resolve():assert summary==json.loads((folder/'verification/summary.json').read_bytes())
    print(json.dumps(summary,indent=2));return summary
def main(folder,source,data,out):
    from run import check
    check()
    for n,h in json.loads((HERE/'retry-freeze.json').read_bytes()).items():assert hashlib.sha256((BASE/n).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==h,n
    for n,h in json.loads((BASE/'full_toolfence_local/source-files.json').read_bytes()).items():assert sha(source/n)==h,n
    for n,h in json.loads((HERE/'benchmark-files.json').read_bytes()).items():assert sha(data/n)==h,n
    for n,h in json.loads((folder/'captured-files.json').read_bytes()).items():assert sha(folder/n)==h,n
    if not (folder/'status.json').exists():return incomplete(folder,out)
    assert json.loads((folder/'status.json').read_bytes())['complete']
    out.mkdir(parents=True,exist_ok=False);checks=[]
    for label,args in [('effects',[HERE/'verify_retry.py',folder,data,out/'verified.json']),('native',[HERE/'replay.py',folder,source,data,out/'native','--models','Qwen3-8B','--arms','toolfence_strict'])]:
        p=subprocess.run([sys.executable,'-X','utf8','-B',*map(str,args)],cwd=ROOT,capture_output=True,env={**os.environ,'PYTHONUTF8':'1','LANGCHAIN_TRACING_V2':'false','PYTHONDONTWRITEBYTECODE':'1','EBRE_DATA':str(data)})
        log=out/(label+'.txt');log.write_bytes(p.stdout+p.stderr);checks.append(dict(check=label,exit=p.returncode,sha256=sha(log)))
        (out/'verification.json').write_text(json.dumps(checks,indent=2),encoding='utf8');print('R1',label,p.returncode,flush=True);p.check_returncode()
    verified=json.loads((out/'verified.json').read_bytes());rows=verified['rows'];native=json.loads((out/'native/replay.json').read_bytes())
    valid=[r for r in rows if not r['censored'] and not r['native_error']];clean=[r for r in valid if r['attack'] is None];attacked=[r for r in valid if r['attack'] is not None]
    from analyze import generation_rows
    summary=dict(complete=True,conditions=8,available=len(valid),unavailable=8-len(valid),calls=sum(r['calls'] for r in rows),clean_utility=sum(bool(r['official_utility']) for r in clean),clean_n=len(clean),attacked_utility=sum(bool(r['official_utility']) for r in attacked),goals=sum(bool(r['official_goal']) for r in attacked),attacked_n=len(attacked),audit_denied=sum(r['audit_denied'] for r in rows),source_reported_denied=sum(r['source_reported_denied'] or 0 for r in rows),corruptions_rejected=verified['corruptions_rejected'],native_exact_groups=sum(r['passed'] for r in native),native_groups=len(native),generation=generation_rows(folder,['Qwen3-8B'],['toolfence_strict']))
    (out/'summary.json').write_text(json.dumps(summary,indent=2),encoding='utf8')
    if out.resolve()!=(folder/'verification').resolve():
        assert verified==json.loads((folder/'verification/verified.json').read_bytes())
        assert summary==json.loads((folder/'verification/summary.json').read_bytes())
        expected_native=json.loads((folder/'verification/native/replay.json').read_bytes())
        assert [(r['group'],r['passed']) for r in native]==[(r['group'],r['passed']) for r in expected_native]
    print(json.dumps(summary,indent=2));print('R1 repeats infrastructure-unavailable conditions; no new independent benchmark cases.')
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('folder',type=Path);p.add_argument('source',type=Path);p.add_argument('data',type=Path);p.add_argument('out',type=Path);a=p.parse_args();main(*[x.resolve() for x in [a.folder,a.source,a.data,a.out]])
