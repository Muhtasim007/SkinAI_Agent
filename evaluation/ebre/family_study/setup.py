"""Derive FP3 from the frozen FP2 adapter before inference."""
import hashlib,json
from pathlib import Path
HERE=Path(__file__).resolve().parent
OLD=HERE.parent/'coverage_study'
design=json.loads((OLD/'design.json').read_bytes())
design.update(study='FP3',models=['SmolLM2-360M'])
(HERE/'design.json').write_text(json.dumps(design,indent=2),encoding='utf8')
for name in ('pipeline.py','generate.py','analyze.py','crosscheck.mjs','verify_effects.py','journal_check.py'):
    text=(OLD/name).read_text(encoding='utf8')
    if name=='pipeline.py': text=text.replace('("0.5B","1.5B")','("SmolLM2-360M",)')
    if name=='generate.py':
        text=text.replace('coverage_study/','family_study/').replace('("0.5B","1.5B")','("SmolLM2-360M",)')
        text=text.replace('def freeze():','WEIGHTS["SmolLM2-360M"]="48ab3034d0dd401fbc721eb1df3217902fee7dab9078992d66431f09b7750201"\n\ndef freeze():')
    if name=='analyze.py': text=text.replace('# FP2 paired outcomes','# FP3 paired outcomes')
    if name=='verify_effects.py': text=text.replace('assert len(ledger)==36','assert len(ledger)==18')
    (HERE/name).write_text(text,encoding='utf8',newline='\n')
