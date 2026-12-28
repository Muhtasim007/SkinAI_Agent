import importlib.metadata as m,json,platform,subprocess,sys
from pathlib import Path
base=Path('evaluation/ebre/native_pipeline');pins=dict(x.strip().split('==') for x in (base/'packages.lock').read_text().splitlines() if x.strip() and not x.startswith('#'))
assert all(m.version(k)==v for k,v in pins.items())
r=subprocess.run(['uv','pip','check','--python',sys.executable],capture_output=True,text=True)
record=dict(python=platform.python_version(),pinned_packages=len(pins),all_versions_match=True,dependency_check_exit=r.returncode,dependency_check_stdout=r.stdout,dependency_check_stderr=r.stderr)
(base/'evidence/preflight/environment.json').write_text(json.dumps(record,indent=2),encoding='utf8');print(record);r.check_returncode()
