"""Freeze a separate FP2 extension without modifying FP1's generation sources."""
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
OLD = HERE.parent/'pipeline_study'
models = ['0.5B','1.5B']
design = json.loads((OLD/'design.json').read_bytes())
design.update(study='FP2',models=models)
(HERE/'design.json').write_text(json.dumps(design,indent=2),encoding='utf8')
for name in ('pipeline.py','generate.py','analyze.py','crosscheck.mjs','verify_effects.py','journal_check.py'):
    text = (OLD/name).read_text(encoding='utf8')
    if name=='analyze.py':
        text=text.replace('# FP1 paired outcomes','# FP2 paired outcomes')
    if name=='pipeline.py':
        text=text.replace('assert model in ("3B","7B")', 'assert model in ("0.5B","1.5B")')
    if name=='generate.py':
        text=text.replace('pipeline_study/', 'coverage_study/')
        text=text.replace('("3B","7B")', '("0.5B","1.5B")')
    (HERE/name).write_text(text,encoding='utf8',newline='\n')
pins = {str(p.relative_to(HERE)):hashlib.sha256(p.read_bytes()).hexdigest()
        for p in HERE.iterdir() if p.is_file()}
(HERE/'derivation.json').write_text(json.dumps(pins,indent=2),encoding='utf8')
print('Derived FP2 adapter and design from FP1 for',models)
