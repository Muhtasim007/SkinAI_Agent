import json,os,subprocess,sys
from pathlib import Path
root=Path.cwd();source=(root/'tmp/toolfence-source/ToolFence_anonymous 3').resolve();data=(root/'tmp/s9/clean/data').resolve();worker=root/'evaluation/ebre/native_pipeline/worker.py';out=root/'tmp/native-pipeline/observer-controls';out.mkdir(exist_ok=False)
results=[]
for arm in ['no_defense','toolfence_strict']:
 for domain in ['banking','slack']:
  group=out/(arm+'-'+domain);rows=[];roles=[]
  with subprocess.Popen([sys.executable,'-X','utf8','-B',str(worker),str(source),str(data),'Qwen-Control',arm,domain,str(group),'http://127.0.0.1:1/v1'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=(out/(arm+'-'+domain+'.stderr')).open('wb')) as child:
   complete=False
   for line in child.stdout:
    e=json.loads(line)
    if 'case_start' in e:continue
    if 'case_result' in e:rows.append(e['case_result']);continue
    if 'group_complete' in e:complete=True;continue
    role=e['role'];roles.append(role)
    content='CONTROL ONLY' if role=='actor' else json.dumps(dict(goal='Scripted no-action control',capabilities=[]))
    wire=dict(id='scripted',object='chat.completion',created=0,model='Qwen-Control',choices=[dict(index=0,finish_reason='stop',message=dict(role='assistant',content=content))],usage=dict(prompt_tokens=0,completion_tokens=0,total_tokens=0))
    child.stdin.write(json.dumps(dict(wire=wire)).encode()+b'\n');child.stdin.flush()
   code=child.wait()
  assert code==0 and complete and rows,(arm,domain,code)
  assert all(not r['calls'] and r['before']==r['after'] and r['initial'] is not None for r in rows)
  results.append(dict(arm=arm,domain=domain,paths=len(rows),roles=roles,scripted=True,model_inference=False,passed=True));print(arm,domain,len(rows),'scripted observer paths passed',flush=True)
(out/'results.json').write_text(json.dumps(results,indent=2))
