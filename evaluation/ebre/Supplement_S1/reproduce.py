"""One offline replay, with exclusive output directory and append-only command log."""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys

from freeze import ROOT, inputs

def verify():
    entries = (ROOT/"MANIFEST.sha256").read_text(encoding="utf-8").splitlines()
    for line in entries:
        expected,name = line.split("  ",1)
        if hashlib.sha256((ROOT/name).read_bytes()).hexdigest()!=expected:
            raise ValueError(f"Checksum mismatch: {name}")
    print("Verified",len(entries),"files")

def run(dest,analysis=True):
    dest = dest.resolve()
    if dest.exists():
        raise FileExistsError("Choose a new output directory")
    reference = ROOT/"load_results/freeze.json"
    if reference.exists() and inputs()!=json.loads(reference.read_bytes())["inputs"]:
        raise ValueError("Source or data differ from the study freeze")
    env = {k:v for k,v in os.environ.items() if k.upper() in (
        "PATH","SYSTEMROOT","USERPROFILE","HOME","LOCALAPPDATA","TEMP","TMP","TMPDIR","WINDIR","LANG")}
    env.update(PYTHONUTF8="1",PYTHONDONTWRITEBYTECODE="1",PYTHONNOUSERSITE="1")
    steps = [("freeze.txt",["freeze.py",str(dest)]),("formal.json",["formal/check.py"]),
             ("tests.txt",["-m","unittest","discover","-s","tests/adversarial","-v"]),
             ("transfer.txt",["transfer.py",str(dest)])]
    steps.extend((p+".json",["-m","bench.hosted","--provider",p,"--model","test-model"])
                 for p in ("openai","anthropic","gemini"))
    steps.extend([("matrix.txt",["compare.py",str(dest)]),("performance.txt",["performance.py",str(dest)])])
    if analysis:
        steps.append(("analysis.txt",["analyze.py",str(dest)]))
    failed = []
    for name,args in steps:
        t = datetime.now(timezone.utc).isoformat()
        r = subprocess.run([sys.executable,*args],env=env,cwd=ROOT,capture_output=True,
                           encoding="utf8",errors="replace")
        if not dest.exists():
            raise RuntimeError(r.stderr)
        output = (r.stdout+r.stderr).replace(str(Path.home()),"[home]").replace(str(ROOT),"[S1]")
        with (dest/name).open("x",encoding="utf8") as f:
            f.write(output)
        cmd = ["<out>" if x==str(dest) else x for x in args]
        with (dest/"commands.jsonl").open("a") as f:
            print(json.dumps(dict(utc=t,args=cmd,exit=r.returncode,log=name)),file=f)
        print(name,r.returncode,flush=True)
        if r.returncode:
            failed.append(name)
    if failed:
        raise SystemExit("Failed steps: "+str(failed))

if __name__=="__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--out",type=Path)
    parser.add_argument("--verify",action="store_true")
    opt = parser.parse_args()
    if opt.verify:
        verify()
    if opt.out:
        run(opt.out)
    if not (opt.verify or opt.out):
        parser.error("Use --out NEW_DIR or --verify")
