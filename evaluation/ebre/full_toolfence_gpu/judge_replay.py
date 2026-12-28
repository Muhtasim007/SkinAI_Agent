"""Reconstruct JG1 native decisions from included synthetic replies."""
import json,subprocess,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
folder,source=map(lambda p:Path(p).resolve(),sys.argv[1:])
if not __debug__:raise RuntimeError('Enable assertions')
for model in ['3B','7B']:
    entries=list(map(json.loads,(folder/(model+'-judges.raw')).read_bytes().splitlines()));i=0;observed=None
    with subprocess.Popen([sys.executable,'-X','utf8','-B',str(HERE/'judges.py'),'worker',str(source)],stdin=subprocess.PIPE,stdout=subprocess.PIPE) as child:
        for line in child.stdout:
            event=json.loads(line)
            if 'result' in event:observed=event;continue
            assert event==entries[i]['request'];child.stdin.write(json.dumps(entries[i]['reply']).encode()+b'\n');child.stdin.flush();i+=1
        assert child.wait()==0 and i==len(entries)
    assert observed==json.loads((folder/(model+'-judges.json')).read_bytes())
    assert len(observed['result'])==4
    print(model,'four native literal-authority probe verdicts reconstructed')
