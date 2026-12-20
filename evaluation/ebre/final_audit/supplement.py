"""Create Supplement S10 as an overlay without changing S1-S9."""
import hashlib,json,sys,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
HERE=Path(__file__).resolve().parent
target=Path(sys.argv[1])
paths=[p for p in HERE.rglob('*') if p.is_file() and '__pycache__' not in p.parts]
paths.extend(ROOT/'evaluation/ebre/release_audit'/n for n in ['paper.py','paper.md.in','MANUSCRIPT.md'])
paths.append(ROOT/'output/pdf/EBRE-supervisor-revision.pdf')
manifest=dict(supplement='S10',release_tag='supervisor-final-audit-2026-12-20',starting_commit='898e02bdc35d7c80406b2ed5030e55258fe29622',scope='Overlay on the matching research release. Upstream sources and weights are separate dependencies.',files={})
with zipfile.ZipFile(target,'w',compression=zipfile.ZIP_DEFLATED) as z:
    for p in sorted(paths):
        name=p.relative_to(ROOT).as_posix();data=p.read_bytes()
        manifest['files'][name]=hashlib.sha256(data).hexdigest();z.writestr(name,data)
    z.writestr('S10-MANIFEST.json',json.dumps(manifest,indent=2))
with zipfile.ZipFile(target) as z:
    assert z.testzip() is None
    assert all(hashlib.sha256(z.read(n)).hexdigest()==h for n,h in manifest['files'].items())
target.with_suffix('.sha256').write_text(hashlib.sha256(target.read_bytes()).hexdigest()+'  '+target.name+'\n')
print(len(paths),'files in Supplement S10')
