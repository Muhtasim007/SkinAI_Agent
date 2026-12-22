"""Package the committed research tree with a manifest for local review."""
import hashlib,importlib.util,json,subprocess,sys,zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
if not __debug__: raise RuntimeError('Enable assertions')
def git(*a):return subprocess.check_output(['git',*a],cwd=ROOT).decode().strip()
assert not git('status','--porcelain')
spec=importlib.util.spec_from_file_location('prior_package',ROOT/'evaluation/ebre/release_audit/package_release.py')
m=importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)
paths=git('ls-files','-z','--',*m.PATHS,'output/Supplement_S10.zip','output/Supplement_S10.sha256','output/Supplement_S11.zip','output/Supplement_S11.sha256','output/Supplement_S12.zip','output/Supplement_S12.sha256').rstrip('\0').split('\0')
manifest=dict(commit=git('rev-parse','HEAD'),files={})
target=Path(sys.argv[1])
with zipfile.ZipFile(target,'x',compression=zipfile.ZIP_DEFLATED) as z:
    for path in sorted(paths):
        data=(ROOT/path).read_bytes()
        manifest['files'][path]=hashlib.sha256(data).hexdigest()
        z.writestr(path,data)
    z.writestr('MANIFEST.json',json.dumps(manifest,indent=2))
with zipfile.ZipFile(target) as z:assert z.testzip() is None
target.with_suffix('.sha256').write_text(hashlib.sha256(target.read_bytes()).hexdigest()+'  '+target.name+'\n')
print(manifest['commit'],len(paths),'files')
