"""Model-free checks of FP2. Requires only Python and Node unless --effects is set."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
BASE = HERE.parent
if not __debug__:
    raise RuntimeError('Enable assertions')
for path, expected in json.loads((HERE/'freeze.json').read_bytes()).items():
    assert hashlib.sha256((BASE/path).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==expected,path
for name in ('analyze.py','crosscheck.mjs','verify_effects.py','journal_check.py'):
    expected=json.loads((HERE/'derivation.json').read_bytes())[name]
    assert hashlib.sha256((HERE/name).read_bytes()).hexdigest()==expected,name
for args in ([sys.executable,'-X','utf8','-B',str(HERE/'analyze.py')],
             ['node',str(HERE/'crosscheck.mjs')]):
    subprocess.run(args,check=True)
if '--effects' in sys.argv:
    subprocess.run([sys.executable,'-X','utf8','-B',str(HERE/'verify_effects.py')],check=True)
print('FP2 pins and checks passed')
