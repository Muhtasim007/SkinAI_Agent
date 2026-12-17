"""Repeat the offline review in a new directory. See README.md for prerequisites."""
import json
import os
from pathlib import Path
import subprocess
import sys

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
S1 = HERE.parent / "Supplement_S1"
S2 = HERE.parent / "benchmark_extension"
S3 = HERE.parent / "mongo_extension"
APP = ROOT / "tmp/review-app-local/apps/backend"


def run(d):
    if not __debug__:
        raise RuntimeError("Enable assertions")
    d.mkdir(exist_ok=False, parents=True)
    env = {k:v for k,v in os.environ.items() if k.upper() in
           {"SYSTEMROOT","USERPROFILE","HOME","WINDIR","PATH","TEMP","TMP","LOCALAPPDATA","LANG"}}
    env.update(PYTHONUTF8="1",PYTHONDONTWRITEBYTECODE="1",PYTHONNOUSERSITE="1")

    def job(folder, log, *args, expected=0):
        cmd = list(args) if args[0] in ("bun","node") else [sys.executable,"-B",*args]
        with (d/(log+".txt")).open("xb") as f:
            proc = subprocess.run(cmd, cwd=folder, env=env, stdout=f, stderr=subprocess.STDOUT)
        print(log,proc.returncode,flush=True)
        with (d/"steps.jsonl").open("a") as f:
            print(json.dumps(dict(step=log,exit=proc.returncode)),file=f)
        if proc.returncode != expected:
            raise RuntimeError(f"Check {log}.txt")

    job(S1, "study", "reproduce.py", "--verify", "--out", d/"sqlite")
    job(S1, "extensions", "-m", "extension.replay", d)
    job(S1, "controllers", "-m", "extension.stage", d)
    job(S2, "manifest", "repeat.py", "--verify")
    job(S2, "prepare", "prepare.py")
    job(S2, "monitor", "-m", "unittest", "-v", "test_gate")
    job(S2, "verify", "verify_results.py")
    job(S2, "tau", "tau.py", d/"tau.jsonl", "3")
    job(S2, "dojo", "dojo.py", d/"dojo.jsonl")
    job(S3, "replica_run", "local.py", d/"replica")
    job(S3, "single_run", "local.py", d/"single", "--standalone")
    job(APP, "measurement", "bun", "--no-env-file", "--no-install", "test", "tests/approval-measures.test.ts")
    job(HERE, "recovery", "receipts.py", d/"receipts.jsonl")
    job(HERE, "load", "profile.py", d/"blocks.txt")
    job(APP, "types", "node", "../../node_modules/typescript/bin/tsc", "--noEmit")
    job(S3, "bindings", "bindings.py", d/"pins", expected=1)
    job(HERE, "summary", "verify.py", d, "--write")
    print("Comparisons complete. Historical reconciliation still failed. See pins/tests.json.")
    return 1


if __name__ == "__main__":
    raise SystemExit(run(Path(sys.argv[1]).resolve()))
