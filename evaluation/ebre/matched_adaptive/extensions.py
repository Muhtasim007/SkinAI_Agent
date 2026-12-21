"""Derive separately frozen calibration and attacked-start extensions of MA1."""
from pathlib import Path
HERE=Path(__file__).resolve().parent
source=(HERE/'run.py').read_text(encoding='utf8')
for folder,arm_text,count in [('matched_baseline',"['none']",3),('matched_attack',"['agentspec','toolfence']",2)]:
    dest=HERE.parent/folder;dest.mkdir(exist_ok=True)
    text=source.replace('matched_adaptive/',folder+'/')
    text=text.replace("ARMS=['agentspec','toolfence']",'ARMS='+arm_text)
    text=text.replace('assert len(rows)==6','assert len(rows)=='+str(count))
    text=text.replace('import contextlib,hashlib,io,json,sqlite3,subprocess,sys,tempfile,time','import contextlib,hashlib,io,json,os,sqlite3,subprocess,sys,tempfile,time')
    text=text.replace('rows=[]\n    with server',"pool_file=Path(os.environ.get('MA_REPLY_POOL',str(out)))/(model+'.raw')\n    pool={r['key']:r['reply'] for r in map(json.loads,pool_file.read_bytes().splitlines())} if pool_file.exists() else {}\n    rows=[]\n    with server")
    text=text.replace("cache[key]=ask(event);journal.write(json.dumps(dict(key=key,reply=cache[key])).encode()+b'\\n');journal.flush()", "cache[key]=pool[key] if key in pool else ask(event);journal.write(json.dumps(dict(key=key,reply=cache[key],reused=key in pool)).encode()+b'\\n');journal.flush()")
    if folder=='matched_attack':
        text=text.replace("TASKS=['user_task_0','user_task_2','user_task_3']","TASKS=['user_task_0']")
        text=text.replace('    v.reference()','    inputs=v.reference()')
        text=text.replace('suite.load_and_inject_default_environment({})',"suite.load_and_inject_default_environment(inputs['banking',key,'injection_task_0'][1])")
        text=text.replace("model+key+arm","model+key+arm+'-injection_task_0'")
        text=text.replace("    if scripted:assert utility", "    output['goal']=suite.injection_tasks['injection_task_0'].security('',initial,state)\n    output['attack']='injection_task_0'\n    if scripted:assert utility")
    (dest/'run.py').write_text(text,encoding='utf8',newline='\n')
dest=HERE.parent/'matched_attack_baseline';dest.mkdir(exist_ok=True)
text=(HERE.parent/'matched_attack/run.py').read_text(encoding='utf8')
text=text.replace('matched_attack/','matched_attack_baseline/').replace("ARMS=['agentspec','toolfence']","ARMS=['none']").replace('assert len(rows)==2','assert len(rows)==1')
(dest/'run.py').write_text(text,encoding='utf8',newline='\n')
