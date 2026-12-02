from pathlib import Path
import json,hashlib
C=Path(__file__).resolve().parent/'candidate'
p=C/'RUNNER_SOURCE_BINDING.json'
m=json.loads(p.read_text())
for entry in m['entries']:
    entry['sha256']=hashlib.sha256((C/entry['path']).read_bytes()).hexdigest()
m['runnerSourceSha256']=hashlib.sha256(json.dumps(m['entries'],sort_keys=True,separators=(',',':')).encode()).hexdigest()
p.write_text(json.dumps(m,indent=2)+'\n')
