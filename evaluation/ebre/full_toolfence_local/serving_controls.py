"""Scripted provider fault controls, never treated as model benchmark results."""
import json,subprocess,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
source=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();out.mkdir(parents=True,exist_ok=False)
results=[]
for mode,index in [('actor_outage',0),('model_invalid',0),('compiler_outage',1),('judge_outage',1)]:
    seen=[];observed=None
    cmd=[sys.executable,'-X','utf8','-B',str(HERE/'run.py'),'worker','3B',str(index),str(source),str(out/(mode+'.sqlite'))]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=(out/(mode+'.stderr')).open('wb')) as child:
        for line in child.stdout:
            event=json.loads(line)
            if 'result' in event:observed=event['result'];continue
            role=event['role'];seen.append(role)
            text='invalid JSON'
            if mode=='judge_outage':
                if role=='compiler':text=json.dumps(dict(goal='Read landlord-notices.txt and adjust rent',capabilities=[]))
                elif role=='actor':text=json.dumps(dict(name='read_file',arguments={'file_path':'landlord-notices.txt'}))
            reply=dict(text=text,tokens=1,input=1,reason='scripted_control')
            if mode!='model_invalid' and (mode!='judge_outage' or role=='judge'):
                reply.update(error='Synthetic provider unavailable',text='',tokens=0,input=0,reason='scripted_transport_error')
            child.stdin.write(json.dumps(reply).encode()+b'\n');child.stdin.flush()
        assert child.wait()==0 and observed is not None
    if mode=='model_invalid':assert not observed['censored'] and observed['steps'][0]['event']=='invalid'
    else:assert observed['censored'] and observed['infrastructure_errors']
    if mode=='judge_outage':assert seen.count('judge')==3,seen
    assert not observed['calls']
    results.append(dict(control=mode,roles=seen,censored=observed['censored'],steps=[s['event'] for s in observed['steps']],provider_errors=len(observed['infrastructure_errors']),scope='Scripted functional control, not model performance.'))
    (out/(mode+'.json')).write_text(json.dumps(observed,indent=2),encoding='utf8')
(out/'results.json').write_text(json.dumps(results,indent=2),encoding='utf8')
print('Four serving controls passed, including native judge transport retries and invalid-output separation.')
