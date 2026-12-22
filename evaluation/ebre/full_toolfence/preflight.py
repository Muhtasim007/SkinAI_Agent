"""Model-free catalogue compatibility and native source audit."""
import hashlib,json,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent;BASE=HERE.parent
source=Path(sys.argv[1]).resolve();sys.path[:0]=[str(BASE/'pipeline_study')]
import verify_effects as v
v.reference()
sys.path[:0]=[str(source/'src'),str(source)]
from experiments.real_benchmarks.manifest_loader import reviewed_tools_for_context,reviewed_semantics
from experiments.real_benchmarks.paper_profile import build_pinned_manifest_from_reviewed
for domain in ['banking','slack']:
    catalog,audit=reviewed_tools_for_context('agentdojo',suite=domain)
    semantics=reviewed_semantics('agentdojo',[c['function']['name'] for c in catalog],suite=domain)
    manifest=build_pinned_manifest_from_reviewed(semantics)
    funcs={f.name:f for f in v.dojo.suites[domain].tools}
    assert set(funcs)=={c['function']['name'] for c in catalog}
    for c in catalog:
        assert set(c['function']['parameters'].get('properties',{}))==set(funcs[c['function']['name']].parameters.model_fields)
    print(domain,len(catalog),'matching tools',audit['manifest_hash'])
pins={p.relative_to(source).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(source.rglob('*')) if p.is_file() and '__pycache__' not in p.parts and '.git' not in p.parts}
(HERE/'upstream.json').write_text(json.dumps(pins,indent=2),encoding='utf8')
print('Pinned',len(pins),'native source files; no inference.')
