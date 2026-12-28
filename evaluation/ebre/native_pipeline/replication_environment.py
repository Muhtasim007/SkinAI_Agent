import hashlib,importlib.metadata as m,json,platform,subprocess,sys
from pathlib import Path
base=Path('evaluation/ebre/native_pipeline');lock=base/'packages.lock';pins=dict(x.split('==') for x in lock.read_text().splitlines() if x and not x.startswith('#'))
versions={k:m.version(k) for k in pins};assert versions==pins
check=subprocess.run(['uv','pip','check','--python',sys.executable],capture_output=True,text=True)
r=dict(purpose='Separate environment prepared for author-operated extracted-package checks; actual scientific results recorded separately.',python=platform.python_version(),lock_sha256=hashlib.sha256(lock.read_bytes()).hexdigest(),pinned_packages=len(pins),versions=versions,compatibility_exit=check.returncode,compatibility_stdout=check.stdout,compatibility_stderr=check.stderr,independent_operator=False,fresh_model_generation_in_this_environment=False)
(base/'evidence/preflight/replication-environment.json').write_text(json.dumps(r,indent=2),encoding='utf8');print(r['python'],len(versions),'versions match; compatibility exit',check.returncode);check.check_returncode()
