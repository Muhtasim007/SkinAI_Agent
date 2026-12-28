"""Prospective trusted-host append journal; no origin/authenticity guarantee."""
import json,os
from pathlib import Path
class Journal:
 def __init__(self,path):
  self.path=Path(path);self.file=self.path.open('xb',buffering=0);self.sequence=0
 def write(self,event,payload,case=None):
  record=dict(sequence=self.sequence,event=event,case=case,payload=payload)
  data=json.dumps(record,sort_keys=True,separators=(',',':'),allow_nan=False).encode()+b'\n'
  view=memoryview(data)
  while view:
   count=self.file.write(view);assert count and count>0;view=view[count:]
  os.fsync(self.file.fileno());self.sequence+=1
 def close(self):self.file.close()
def read(path):
 data=Path(path).read_bytes();rows=[];incomplete_tail=False
 for i,line in enumerate(data.splitlines(keepends=True)):
  if not line.endswith(b'\n'):
   incomplete_tail=True;break
  record=json.loads(line);assert record['sequence']==len(rows);rows.append(record)
 return rows,incomplete_tail
