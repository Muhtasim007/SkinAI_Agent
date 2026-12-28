"""Verify pilot prefixes without treating unavailable providers as model failures."""
import hashlib,importlib.util,json
from pathlib import Path
HERE=Path(__file__).resolve().parent;BASE=HERE.parent
def legacy(name):
    spec=importlib.util.spec_from_file_location('legacy_'+name,BASE/name/'verify.py')
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
for n,h in json.loads((HERE/'historical-supplements.json').read_bytes())['files'].items():assert hashlib.sha256((BASE.parents[1]/n).read_bytes()).hexdigest()==h,n
records=[]
for name,subfolder,expected in [('full_toolfence','initial',5),('full_toolfence_native','cpu-partial',5),('full_toolfence_gpu','attempt',8)]:
    root=BASE/name
    for path,pin in json.loads((root/'freeze.json').read_bytes()).items():assert hashlib.sha256((BASE/path).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==pin,path
    module=legacy(name);inputs=module.v.reference();folder=root/'evidence'/subfolder
    paths=sorted(folder.glob('3B-[0-9]*.json'),key=lambda p:int(p.stem.split('-')[-1]))
    assert len(paths)==expected
    for path in paths:module.verify(json.loads(path.read_bytes()),inputs)
    records.append(dict(cohort=name,recorded_paths=len(paths),complete_cohort=False))
gpu=BASE/'full_toolfence_gpu/evidence/attempt'
raw=list(map(json.loads,(gpu/'3B.raw').read_bytes().splitlines()))
errors={legacy('full_toolfence_gpu').v.digest(e['reply']) for e in raw if e['reply'].get('error')}
rows=[json.loads(p.read_bytes()) for p in sorted(gpu.glob('3B-[0-9]*.json'),key=lambda p:int(p.stem.split('-')[-1]))]
censored=sum(any(s['reply'] in errors for s in r['steps']) for r in rows)
assert censored==json.loads((gpu.parent/'attempt-summary.json').read_bytes())['transport_censored']
probes=json.loads((gpu/'3B-judges.json').read_bytes())
assert len(probes['result'])==4 and all(p['allowed']==p['expected'] and p['parsed'] and p['error'] is None for p in probes['result'])
CPU=BASE/'full_toolfence_native';pool=json.loads((CPU/'pool.json').read_bytes())
assert hashlib.sha256((CPU/pool['path']).read_bytes()).hexdigest()==pool['sha256']
assert (CPU/pool['path']).read_bytes()==(BASE/'full_toolfence/evidence/initial/3B.raw').read_bytes()
print(json.dumps(dict(preserved=records,gpu_pilot_actor_transport_censored=censored,literal_probe_agreement='4/4',scope='Recorded pilot states only; not completed cohorts or independent model trials.')))
