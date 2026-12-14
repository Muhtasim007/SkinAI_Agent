"""Offline extraction and verification of official upstream files. No downloaded code runs here."""
import argparse
from pathlib import Path
import shutil
import urllib.request
import zipfile
from common import SPEC,DATA,check_archive

SOURCES={
 "tau":("sierra-research/tau-bench","tau-source.zip",("tau_bench/","historical_trajectories/")),
 "dojo":("ethz-spylab/agentdojo","agentdojo.zip",("src/",))
}

def prepare(download=False):
    DATA.mkdir(parents=True,exist_ok=True)
    for name,(repository,filename,folders) in SOURCES.items():
        path=DATA/filename
        url=f"https://codeload.github.com/{repository}/zip/"+SPEC[name]["rev"]
        if not path.exists() and download:
            with urllib.request.urlopen(url,timeout=300) as source,path.open("xb") as target:
                shutil.copyfileobj(source,target)
        if not path.exists():
            raise FileNotFoundError(f"Place {url} in {path} or explicitly request --download")
        check_archive(path,name)
        root=DATA/name
        expected=set()
        with zipfile.ZipFile(path) as z:
            for info in z.infolist():
                entry=info.filename.split("/",1)[-1]
                if info.is_dir() or not (entry.startswith(folders) or entry=="LICENSE"):
                    continue
                p=root/entry
                if not p.resolve().is_relative_to(root.resolve()) or p.is_symlink():
                    raise ValueError("Unexpected upstream path")
                content=z.read(info)
                if p.exists():
                    if p.read_bytes()!=content:
                        raise ValueError(f"Changed upstream input: {entry}")
                else:
                    p.parent.mkdir(parents=True,exist_ok=True)
                    with p.open("xb") as f:
                        f.write(content)
                expected.add(p)
        for directory in folders:
            if any(p not in expected for p in (root/directory).rglob("*.py")):
                raise ValueError("Unexpected Python module")
        print(name,len(expected),"files verified")

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--download",action="store_true",help="Retrieve only the two public pinned GitHub archives")
    prepare(parser.parse_args().download)
