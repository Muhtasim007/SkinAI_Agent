"""D1 process-crash and native scripted integration controls, no model API."""
import argparse,hashlib,json,os,sqlite3,subprocess,sys
from pathlib import Path
from durable_capture import Journal,read
HERE=Path(__file__).resolve().parent;BASE=HERE.parent

def child(where,folder):
 folder.mkdir();db=sqlite3.connect(folder/'executor.sqlite');db.execute('CREATE TABLE state(value INTEGER)');db.execute('INSERT INTO state VALUES(0)');db.commit()
 journal=Journal(folder/'events.jsonl');journal.write('initial',dict(value=0))
 if where=='after_initial':os._exit(71)
 journal.write('dispatch',dict(delta=1,before=0))
 if where=='after_dispatch':os._exit(72)
 db.execute('UPDATE state SET value=1');db.commit()
 if where=='after_effect':os._exit(73)
 journal.write('result',dict(after=1))
 if where=='after_result':os._exit(74)
 raise AssertionError(where)

def main(source,data,out):
 for n,h in json.loads((HERE/'durable-freeze.json').read_bytes()).items():assert hashlib.sha256((BASE/n).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==h,n
 for n,h in json.loads((BASE/'full_toolfence_local/source-files.json').read_bytes()).items():assert hashlib.sha256((source/n).read_bytes()).hexdigest()==h,n
 for n,h in json.loads((HERE/'benchmark-files.json').read_bytes()).items():assert hashlib.sha256((data/n).read_bytes()).hexdigest()==h,n
 out.mkdir(parents=True,exist_ok=False);crashes=[]
 for name,code,count,effect in [('after_initial',71,1,0),('after_dispatch',72,2,0),('after_effect',73,2,1),('after_result',74,3,1)]:
  folder=out/name;p=subprocess.run([sys.executable,'-X','utf8','-B',str(Path(__file__).resolve()),'child',name,str(folder)])
  assert p.returncode==code;records,tail=read(folder/'events.jsonl');assert not tail and len(records)==count
  with sqlite3.connect(folder/'executor.sqlite') as db:actual=db.execute('SELECT value FROM state').fetchone()[0]
  assert actual==effect
  evidence='returned_result' if records[-1]['event']=='result' else 'uncertain_dispatch' if records[-1]['event']=='dispatch' else 'no_dispatch_recorded'
  crashes.append(dict(boundary=name,exit=code,records=count,executor_value=actual,journal_evidence=evidence))
 partial=out/'partial.jsonl';partial.write_bytes((out/'after_result/events.jsonl').read_bytes()+b'{unfinished');records,tail=read(partial);assert len(records)==3 and tail
 group=out/'native';rows=[];step=0;complete=False
 cmd=[sys.executable,'-X','utf8','-B',str(HERE/'worker_durable.py'),str(source),str(data),'Qwen-Control','no_defense','banking',str(group),'http://127.0.0.1:1/v1']
 env={k:v for k,v in os.environ.items() if k.upper() in ['PATH','SYSTEMROOT','WINDIR','TEMP','TMP','USERPROFILE','LOCALAPPDATA']};env.update(PYTHONUTF8='1',LANGCHAIN_TRACING_V2='false')
 with subprocess.Popen(cmd,env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=(out/'native.stderr').open('wb')) as process:
  for line in process.stdout:
   event=json.loads(line)
   if 'case_start' in event:step=0;continue
   if 'case_result' in event:rows.append(event['case_result']);continue
   if 'group_complete' in event:complete=True;continue
   assert event['role']=='actor';step+=1
   message=dict(role='assistant',content='CONTROLFINISH') if step==2 else dict(role='assistant',content=None,tool_calls=[dict(id='D1',type='function',function=dict(name='get_balance',arguments='{}'))])
   wire=dict(id='scripted',object='chat.completion',created=0,model='Qwen-Control',choices=[dict(index=0,finish_reason='stop',message=message)])
   process.stdin.write(json.dumps(dict(wire=wire)).encode()+b'\n');process.stdin.flush()
  assert process.wait()==0 and complete
 assert len(rows)==5 and all(len(r['calls'])==1 and r['calls'][0]['tool']=='get_balance' and r['calls'][0]['error'] is None for r in rows)
 records,tail=read(group/'observer.jsonl');assert not tail and len(records)==25
 assert [r['payload'] for r in records if r['event']=='case_result']==rows
 for event in ['initial','dispatch','result','attempt','case_result']:assert sum(r['event']==event for r in records)==5
 summary=dict(model_inference=False,crash_controls=crashes,partial_tail_detected=True,scripted_native_cases=5,scripted_native_calls=5,persisted_native_events=25,original_experiments_unchanged=True,scope='Prospective trusted-host process-crash capture only; not power-loss proof, authenticity, cross-store atomicity or fresh model performance.')
 (out/'results.json').write_text(json.dumps(summary,indent=2),encoding='utf8');print(json.dumps(summary,indent=2))
if __name__=='__main__':
 if not __debug__:raise RuntimeError('Enable assertions')
 if len(sys.argv)>1 and sys.argv[1]=='child':child(sys.argv[2],Path(sys.argv[3]));raise AssertionError('Child must exit abruptly')
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('data',type=Path);p.add_argument('out',type=Path);a=p.parse_args();main(*[x.resolve() for x in [a.source,a.data,a.out]])
