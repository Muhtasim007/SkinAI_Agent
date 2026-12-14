"""Run from verified local archives, preserving every exit code in a fresh directory."""
import argparse
from datetime import datetime,timezone
import json
from pathlib import Path
import os
import subprocess
import sys
from common import ROOT,DATA,file_hash

def verify():
    for row in (ROOT/"MANIFEST.sha256").read_text().splitlines():
        digest,rel=row.split("  ",1)
        if file_hash(ROOT/rel)!=digest:
            raise ValueError(rel)
    print("Manifest verified")

def run(dest):
    if not __debug__:
        raise RuntimeError("Assertions must be enabled")
    dest=dest.resolve()
    dest.mkdir(parents=True,exist_ok=False)
    env={k:v for k,v in os.environ.items() if k.upper() in
         ("PATH","SYSTEMROOT","USERPROFILE","HOME","TEMP","TMP","TMPDIR","LOCALAPPDATA","LANG","WINDIR")}
    env.update(EBRE_DATA=str(DATA),PYTHONUTF8="1",PYTHONDONTWRITEBYTECODE="1",PYTHONNOUSERSITE="1")
    jobs=[
        ("prepare",["prepare.py"]),("tests",["-m","unittest","-v","test_gate"]),
        ("bounds",["bounds.py"]),("inventory",["census.py",dest]),
        ("tau",["tau.py",dest/"tau.jsonl","3"]),("dojo",["dojo.py",dest/"dojo.jsonl"]),
        ("analysis",["analyze.py",dest]),("tau_audit",["crosscheck.py","tau",dest]),
        ("dojo_audit",["crosscheck.py","dojo",dest]),("tau_drift",["drift.py","tau",dest]),
        ("dojo_drift",["drift.py","dojo",dest]),("sensitivity",["sensitivity.py",dest]),
        ("joint",["joint.py",dest]),("robustness",["robustness.py",dest]),
        ("expanded",["expanded.py",dest]),("comparisons",["comparisons.py",dest])]
    for name,args in jobs:
        start=datetime.now(timezone.utc).isoformat()
        result=subprocess.run([sys.executable,"-B",*args],cwd=ROOT,env=env,
                              capture_output=True,encoding="utf8",errors="replace")
        with (dest/(name+".txt")).open("x",encoding="utf8") as f:
            f.write((result.stdout+result.stderr).replace(str(Path.home()),"[home]"))
        with (dest/"commands.jsonl").open("a") as f:
            print(json.dumps(dict(start=start,step=name,exit=result.returncode)),file=f)
        print(name,result.returncode,flush=True)
        result.check_returncode()

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--verify",action="store_true")
    parser.add_argument("--out",type=Path)
    a=parser.parse_args()
    if not a.verify and not a.out:
        parser.error("Use --verify or --out NEW_DIR")
    if a.verify:
        verify()
    if a.out:
        run(a.out)
