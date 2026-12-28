import hashlib,json,subprocess,time
from pathlib import Path
out=Path('tmp/native-pipeline');m=json.loads((out/'model.json').read_bytes());p=out/m['file']
for i in range(12):
 size=p.stat().st_size if p.exists() else 0
 print('Resume attempt',i,'at',size,'of',m['size'],flush=True)
 if size==m['size']:break
 assert size<m['size']
 with (out/('resume-'+str(i)+'.log')).open('wb') as log:r=subprocess.run(['curl.exe','-L','--fail','-C','-','--max-time','900','--output',str(p),m['url']],stdout=log,stderr=log)
 with (out/'download-attempts.jsonl').open('a') as log:log.write(json.dumps(dict(attempt=i,exit=r.returncode,before=size,after=p.stat().st_size))+'\n')
 time.sleep(2)
else:raise RuntimeError('Free download attempt budget exhausted')
h=hashlib.sha256()
with p.open('rb') as f:
 for b in iter(lambda:f.read(8*1024*1024),b''):h.update(b)
assert h.hexdigest()==m['sha256'];(out/'download-verified.json').write_text(json.dumps(dict(sha256=h.hexdigest(),size=p.stat().st_size)))
print('Qwen3 pinned model downloaded and verified',flush=True)
