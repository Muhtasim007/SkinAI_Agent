"""Verify the interrupted FT1 records without treating planned paths as results."""
import hashlib,json,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent;BASE=HERE.parent;OLD=BASE/'full_toolfence'
sys.path.insert(0,str(HERE));from verify import verify,v
for n,h in json.loads((OLD/'freeze.json').read_bytes()).items():assert hashlib.sha256((BASE/n).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==h,n
summary=json.loads((OLD/'evidence/initial-summary.json').read_bytes());assert summary['completed_paths']==5 and summary['planned_paths']==48 and summary['unfinished_index']==5
inputs=v.reference()
for i in range(5):
    row=json.loads((OLD/'evidence/initial'/f'3B-{i}.json').read_bytes());result=verify(row,inputs)
    assert result['utility']==summary['completed'][i]['utility']
CPU=BASE/'full_toolfence_native'
pool=json.loads((CPU/'pool.json').read_bytes());assert hashlib.sha256((CPU/pool['path']).read_bytes()).hexdigest()==pool['sha256']
assert (CPU/pool['path']).read_bytes()==(OLD/'evidence/initial/3B.raw').read_bytes()
print('Five FT1 completed paths directly verified; unfinished index 5 is not counted as an outcome. Actor pool provenance matches.')
