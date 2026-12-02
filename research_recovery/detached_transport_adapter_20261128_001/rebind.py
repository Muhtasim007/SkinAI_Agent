from pathlib import Path
import hashlib,json
C=Path(__file__).resolve().parent/'adapter'
es=[{'path':str(p.relative_to(C)),'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for folder in ['src','frozen_validator'] for p in sorted((C/folder).rglob('*')) if p.is_file()]
(C/'SOURCE_BINDING.json').write_text(json.dumps({'entries':es,'aggregate':hashlib.sha256(json.dumps(es,sort_keys=True,separators=(',',':')).encode()).hexdigest()},indent=2)+'\n')
