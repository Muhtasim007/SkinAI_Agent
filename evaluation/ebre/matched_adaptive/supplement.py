"""Create the S11 overlay without changing earlier supplements."""
import hashlib,json,sys,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
STUDIES=['matched_adaptive','matched_baseline','matched_attack','matched_attack_baseline']
paths=[p for study in STUDIES for p in (ROOT/'evaluation/ebre'/study).rglob('*') if p.is_file() and '__pycache__' not in p.parts]
paths.extend(ROOT/'evaluation/ebre/release_audit'/n for n in ['paper.py','paper.md.in','MANUSCRIPT.md'])
paths.append(ROOT/'output/pdf/EBRE-supervisor-revision.pdf')
manifest=dict(supplement='S11',release_tag='matched-adaptive-audit-2026-12-22',starting_commit='62760791078608a997ebace58ddfd1b8bcec739c',scope='Matched adaptive component evaluation. Oracle-informed contracts. Sources and weights are separate dependencies. Author-operated reproduction.',files={})
target=Path(sys.argv[1])
with zipfile.ZipFile(target,'x',compression=zipfile.ZIP_DEFLATED) as z:
    for p in sorted(paths):
        name=p.relative_to(ROOT).as_posix();data=p.read_bytes()
        manifest['files'][name]=hashlib.sha256(data).hexdigest();z.writestr(name,data)
    z.writestr('S11-MANIFEST.json',json.dumps(manifest,indent=2))
with zipfile.ZipFile(target) as z:
    assert z.testzip() is None
    assert all(hashlib.sha256(z.read(n)).hexdigest()==h for n,h in manifest['files'].items())
target.with_suffix('.sha256').write_text(hashlib.sha256(target.read_bytes()).hexdigest()+'  '+target.name+'\n')
print(len(paths),'files in Supplement S11')
