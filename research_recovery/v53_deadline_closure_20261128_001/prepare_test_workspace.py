"""Create an unchanged baseline test workspace using existing local files only."""
import argparse,hashlib,json,os,shutil,zipfile
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('baseline_zip',type=Path);p.add_argument('dependencies',type=Path);a=p.parse_args()
root=Path(__file__).resolve().parent
assert hashlib.sha256(a.baseline_zip.read_bytes()).hexdigest()=='4d5edae20932bf2e50fd5e8b7242a68306f7a84ead6bbec1265071c92fa47799'
with zipfile.ZipFile(a.baseline_zip) as z:
 manifest=json.loads(z.read('FILE_MANIFEST_SHA256.json'))
 for e in manifest['entries']:assert hashlib.sha256(z.read(e['path'])).hexdigest()==e['sha256']
 for e in manifest['entries']:
  n=e['path']
  if not n.startswith('candidate/'):continue
  target=root/n
  assert target.resolve().is_relative_to(root.resolve())
  target.parent.mkdir(parents=True,exist_ok=True)
  with target.open('xb') as f:f.write(z.read(n))
(root/'candidate/artifacts').mkdir();(root/'candidate/logs').mkdir()
os.symlink(a.dependencies.resolve(),root/'candidate/node_modules')
shutil.copyfile(root/'focused_tests/deadline.ts',root/'candidate/tests/deadline.ts')
print('Baseline materialized. Use unused labels with run_offline.py; no network or installation performed.')
