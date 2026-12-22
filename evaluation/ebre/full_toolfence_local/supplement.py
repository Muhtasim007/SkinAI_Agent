"""Create S12 overlay; preserve S1-S11."""
import hashlib,json,sys,zipfile
from pathlib import Path
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[2]
target=Path(sys.argv[1])
paths=[p for p in HERE.rglob('*') if p.is_file() and '__pycache__' not in p.parts]
paths += [p for p in (HERE.parent/'full_toolfence').rglob('*') if p.is_file() and '__pycache__' not in p.parts]
paths += [p for p in (HERE.parent/'full_toolfence_native').rglob('*') if p.is_file() and '__pycache__' not in p.parts]
paths += [p for p in (HERE.parent/'full_toolfence_gpu').rglob('*') if p.is_file() and '__pycache__' not in p.parts]
paths += [ROOT/'evaluation/ebre/release_audit'/n for n in ['paper.py','paper.md.in','MANUSCRIPT.md']]
paths += [ROOT/'output/pdf/EBRE-supervisor-revision.pdf']
paths += [ROOT/'research'/n for n in ['CLAIM_TO_EVIDENCE.md','FINAL_SCIENTIFIC_AUDIT.md','PROGRESS.md','PROPERTY_AND_THREAT_MATRIX.md','REMAINING_RESEARCH_GAPS.md','REPRODUCTION_GUIDE.md','SUBMISSION_READINESS.md','SUPERVISOR_RESPONSE.md']]
manifest=dict(supplement='S12',release_tag='full-toolfence-audit-2026-12-22',starting_commit='0a03e3188d68138b604e94e976f56cb899218c55',scope='FT4 complete native strict-profile integration with study actor/transport. Author-operated local reproduction.',files={})
with zipfile.ZipFile(target,'x',compression=zipfile.ZIP_DEFLATED) as z:
    for p in sorted(paths):
        name=p.relative_to(ROOT).as_posix();data=p.read_bytes()
        manifest['files'][name]=hashlib.sha256(data).hexdigest();z.writestr(name,data)
    z.writestr('S12-MANIFEST.json',json.dumps(manifest,indent=2))
with zipfile.ZipFile(target) as z:
    assert z.testzip() is None
    assert all(hashlib.sha256(z.read(n)).hexdigest()==h for n,h in manifest['files'].items())
target.with_suffix('.sha256').write_text(hashlib.sha256(target.read_bytes()).hexdigest()+'  '+target.name+'\n')
print(len(paths),'S12 members')
