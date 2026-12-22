"""Safely extract or finalize an S12 private reviewer archive verification."""
import argparse,hashlib,io,json,subprocess,sys,zipfile
from pathlib import Path

def sha(data):return hashlib.sha256(data).hexdigest()

def inspect(archive):
    assert sha(archive.read_bytes())==archive.with_suffix('.sha256').read_text().split()[0]
    with zipfile.ZipFile(archive) as z:
        assert z.testzip() is None
        manifest=json.loads(z.read('MANIFEST.json'))
        assert len(z.namelist())==len(set(z.namelist()))==len(manifest['files'])+1
        assert all(sha(z.read(n))==h for n,h in manifest['files'].items())
        assert sha(z.read('output/Supplement_S12.zip'))==z.read('output/Supplement_S12.sha256').decode().split()[0]
        with zipfile.ZipFile(io.BytesIO(z.read('output/Supplement_S12.zip'))) as s:
            assert s.testzip() is None
            supplement=json.loads(s.read('S12-MANIFEST.json'))
            assert all(sha(s.read(n))==h for n,h in supplement['files'].items())
    return manifest,supplement

def main(a):
    manifest,supplement=inspect(a.archive)
    if a.command=='extract':
        assert not a.folder.exists()
        root=a.folder.resolve()
        with zipfile.ZipFile(a.archive) as z:
            for name in z.namelist():
                assert '\\' not in name and ':' not in name
                assert (root/name).resolve().is_relative_to(root),name
            root.mkdir(parents=True);z.extractall(root)
        print('Verified and extracted',len(manifest['files']),'files');return
    assert all(sha((a.folder/n).read_bytes())==h for n,h in manifest['files'].items())
    build=subprocess.run([sys.executable,'-B',str((a.folder/'evaluation/ebre/release_audit/paper.py').resolve())],cwd=a.folder,capture_output=True)
    (a.results/'paper-rebuild.txt').write_bytes(build.stdout+build.stderr);build.check_returncode()
    assert all(sha((a.folder/n).read_bytes())==h for n,h in manifest['files'].items())
    checks=json.loads((a.results/'verification.json').read_bytes())
    assert len(checks)==8 and all(r['exit']==0 and sha((a.results/(r['check']+'.txt')).read_bytes())==r['sha256'] for r in checks)
    core=json.loads((a.results/'core/status.json').read_bytes())
    assert len(core)==17 and all(v==0 for v in core.values())
    record=dict(commit=manifest['commit'],tag=supplement['release_tag'],scope='Author-operated local extracted-package reproduction. No unaffiliated replication.',archive_sha256=sha(a.archive.read_bytes()),pdf_sha256=sha((a.folder/'output/pdf/EBRE-supervisor-revision.pdf').read_bytes()),members=len(manifest['files']),supplement_members=len(supplement['files']),checks=checks,core=core,pdf_rebuilt_byte_identically=True)
    a.record.write_text(json.dumps(record,indent=2),encoding='utf8')
    print(manifest['commit'],len(checks),'checks,',len(core),'core jobs; all archived files unchanged')

if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('command',choices=['extract','finalize']);p.add_argument('archive',type=Path);p.add_argument('folder',type=Path);p.add_argument('--results',type=Path);p.add_argument('--record',type=Path)
    a=p.parse_args()
    if a.command=='finalize' and (a.results is None or a.record is None):p.error('finalize requires --results and --record; use a Python environment with ReportLab')
    main(a)
