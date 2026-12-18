"""Run all model-free checks from a clean checkout or an extracted private package.

Use a separate empty results directory. No account, GPU, model or network is needed.
"""
import argparse
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[3]
BASE = Path("evaluation/ebre")
FP = BASE/"pipeline_study"
AUDIT = BASE/"release_audit"


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f,"sha256").hexdigest()


def check_package():
    pins = json.loads((ROOT/FP/"freeze.json").read_bytes())
    for name, expected in pins.items():
        content = (ROOT/BASE/name).read_bytes().replace(b"\r\n",b"\n")
        if hashlib.sha256(content).hexdigest() != expected:
            raise ValueError(f"FP1 source mismatch: {name}")
    path = ROOT/"MANIFEST.json"
    if not path.is_file():
        head = subprocess.check_output(["git","rev-parse","HEAD"],cwd=ROOT,text=True).strip()
        changes = subprocess.check_output(["git","status","--porcelain"],cwd=ROOT)
        if changes:
            raise ValueError("A clean Git checkout is required for this route")
        return head, "git"
    manifest = json.loads(path.read_bytes())
    for name, expected in manifest["files"].items():
        target = (ROOT/name).resolve()
        if not target.is_relative_to(ROOT) or digest(target) != expected:
            raise ValueError(f"Package mismatch: {name}")
    return manifest["commit"],"archive"


def review(out, sources, simulator):
    if out.is_relative_to(ROOT) and not out.is_relative_to(ROOT/"tmp"):
        raise ValueError("Keep reviewer output outside the sources or under tmp/")
    revision,kind = check_package()
    out.mkdir(parents=True,exist_ok=False)
    env = {k:v for k,v in os.environ.items() if k.upper() in {
        "PATH","SYSTEMROOT","LOCALAPPDATA","TEMP","TMP","TMPDIR","WINDIR","USERPROFILE","HOME","LANG"}}
    env.update(PYTHONUTF8="1",PYTHONDONTWRITEBYTECODE="1",PYTHONNOUSERSITE="1")
    record = dict(sha=revision,kind=kind,clean=False,commands=[],python=platform.python_version(),
                  node=subprocess.check_output(["node","--version"],env=env,text=True).strip(),
                  system=platform.system(),started=datetime.now(timezone.utc).isoformat(),
                  scope="Self-reproduction on one host. No fresh model generation or database load testing.")
    report = out/"verification.json"

    def execute(name,program,*args):
        start = time.monotonic()
        command = [str(program),*map(str,args)]
        result = subprocess.run(command,env=env,cwd=ROOT,capture_output=True)
        log = out/(name+".txt")
        log.write_bytes(result.stdout+result.stderr)
        short = "node" if program=="node" else ("python" if program==sys.executable else "simulator-python")
        logical = [short]+[str(arg).replace(str(out),"RESULTS") for arg in args]
        record["commands"].append(dict(command=" ".join(logical),exit=result.returncode,
            seconds=round(time.monotonic()-start,3),log=log.name,sha256=digest(log)))
        report.write_text(json.dumps(record,indent=2),encoding="utf8")
        print(name,result.returncode,flush=True)
        result.check_returncode()
        return result.stdout

    flags = ["-X","utf8","-B"]
    execute("node","node",FP/"crosscheck.mjs")
    execute("core",sys.executable,*flags,AUDIT/"core.py",out/"core")
    record["core"] = json.loads((out/"core/status.json").read_bytes())
    execute("menus",sys.executable,*flags,BASE/"adaptive_study/analyze6.py")
    execute("fp1",sys.executable,*flags,FP/"analyze.py")
    execute("ta1",sys.executable,*flags,FP/"tau_agent.py")
    if sources:
        data = out/"data"
        data.mkdir()
        for name in ("agentdojo.zip","tau-source.zip"):
            shutil.copyfile(sources/name,data/name)
        env["EBRE_DATA"] = str(data)
        execute("sources",simulator,*flags,BASE/"benchmark_extension/prepare.py")
        execute("state-replay",simulator,*flags,FP/"verify_effects.py")
        execute("tau-sample",simulator,*flags,FP/"tau_agent.py","--sample")
        execute("witness",simulator,*flags,BASE/"recovery_study/witness.py")
        output = execute("fr1",simulator,*flags,AUDIT/"check_fresh.py",AUDIT/"evidence/fr1-retry")
        assert json.loads(output) == json.loads((ROOT/AUDIT/"evidence/fr1-scores.json").read_bytes())
        record["fr1_match"] = True
    else:
        record["unverified"] = ["official simulator replay"]
    record["pdf_sha256"] = digest(ROOT/"output/pdf/EBRE-supervisor-revision.pdf")
    assert check_package() == (revision,kind)
    record["clean"] = True
    report.write_text(json.dumps(record,indent=2),encoding="utf8")
    print("Verification complete",kind,revision)


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Enable assertions")
    parser = argparse.ArgumentParser()
    parser.add_argument("out",type=Path)
    parser.add_argument("--sources",type=Path)
    parser.add_argument("--simulator",type=Path,default=Path(sys.executable))
    args = parser.parse_args()
    review(args.out.resolve(),args.sources,args.simulator.resolve())
