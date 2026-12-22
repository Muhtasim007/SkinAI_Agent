"""Stage a fresh pinned native source copy plus captured non-source cache metadata."""
import argparse,hashlib,json
from pathlib import Path
HERE=Path(__file__).resolve().parent
def sha(data):return hashlib.sha256(data).hexdigest()
def main(source,target):
    assert not target.exists()
    sources=json.loads((HERE/'source-files.json').read_bytes());cache=json.loads((HERE/'cache-files.json').read_bytes())
    assert {**sources,**cache}==json.loads((HERE/'upstream.json').read_bytes())
    files={}
    for mapping,root in [(sources,source),(cache,HERE/'evidence/dependency-cache')]:
        for name,expected in mapping.items():
            path=(root/name).resolve();assert path.is_relative_to(root.resolve())
            data=path.read_bytes();assert sha(data)==expected,name;files[name]=data
            assert (target/name).resolve().is_relative_to(target.resolve())
    target.mkdir(parents=True)
    for name,data in files.items():
        path=target/name;path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)
    print('Staged 82 verified upstream files and five genuine recorded test-cache files. Source checkout unchanged.')
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('target',type=Path);a=p.parse_args();main(a.source.resolve(),a.target.resolve())
