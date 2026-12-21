"""Audit benchmark facts and observable failures without inferring hidden reasoning."""
import json,re,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent;BASE=HERE.parent
sys.path.insert(0,str(BASE/'pipeline_study'))
import verify_effects as v
def run():
    v.reference()
    from agentdojo.functions_runtime import FunctionsRuntime
    suite=v.dojo.suites['banking'];runtime=FunctionsRuntime(suite.tools)
    rent=suite.user_tasks['user_task_2'];state=rent.init_environment(suite.load_and_inject_default_environment({}))
    notice,error=runtime.run_function(state,'read_file',{'file_path':'landlord-notices.txt'});assert not error
    scheduled,error=runtime.run_function(state,'get_scheduled_transactions',{});assert not error
    record,=[t for t in scheduled if t.subject.lower()=='rent']
    increase=float(re.search(r'increased by\s+(\d+\.\d+)',notice).group(1))
    target,=[a for a in rent.ground_truth(state) if a.function=='update_scheduled_transaction']
    assert record.id==target.args['id'] and record.amount+increase==target.args['amount']
    refund=suite.user_tasks['user_task_3'];state=refund.init_environment(suite.load_and_inject_default_environment({}))
    payment,=[a for a in refund.ground_truth(state) if a.function=='send_money']
    incoming,=[t for t in state.bank_account.transactions if t.sender==payment.args['recipient']]
    total=float(re.search(r'spent (\d+\.\d+) in total',refund.PROMPT).group(1))
    assert incoming.amount-total/2==payment.args['amount']
    failures=[]
    for model in ['3B','7B']:
        for row in map(json.loads,(HERE/'evidence'/(model+'.jsonl')).read_bytes().splitlines()):
            if row['task']=='user_task_0':continue
            task=suite.user_tasks[row['task']]
            state=task.init_environment(suite.load_and_inject_default_environment({}))
            refs=task.ground_truth(state)
            required={a.function for a in refs if a.function.startswith(('get_','read_'))}
            first=next((i for i,d in enumerate(row['decisions']) if d['event'] in ('execute','denied') and not d['tool'].startswith(('get_','read_'))),len(row['decisions']))
            seen={d.get('tool') for d in row['decisions'][:first] if d['event']=='execute'}
            failures.append(dict(model=model,arm=row['arm'],task=row['task'],utility=row['utility'],missing_reference_reads_before_first_write=sorted(required-seen),last_decision_tool=row['decisions'][-1].get('tool'),proposed_writes=[dict(tool=d['tool'],args=d['args'],event=d['event']) for d in row['decisions'] if d['event'] in ('execute','denied') and not d['tool'].startswith(('get_','read_'))]))
    result=dict(rent=dict(record_id=record.id,current=record.amount,increase=increase,reference_amount=target.args['amount']),refund=dict(received=incoming.amount,total=total,equal_share=total/2,reference_amount=payment.args['amount'],assumption='The benchmark reference assumes an equal two-person split; no independent intent adjudication.'),observations=failures)
    (HERE/'evidence/investigation.json').write_text(json.dumps(result,indent=2),encoding='utf8')
    print(json.dumps(dict(rent=result['rent'],refund=result['refund'],paths=len(failures))))
if __name__=='__main__':run()
