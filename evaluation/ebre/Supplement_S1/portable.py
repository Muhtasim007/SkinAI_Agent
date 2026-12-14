"""Optional Git + Bun comparison. Original archived files are never written."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import zipfile

REV = "bac31e755bc81a1eef7d068687cc1340ce53ee72"
TREE = "research_recovery/v53_security_acceptance_20261127_001/candidate"

def run(out):
    out.mkdir(exist_ok=False,parents=True)
    repo = Path(subprocess.check_output(["git","rev-parse","--show-toplevel"],text=True).strip())
    (repo/"tmp").mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=repo/"tmp") as tmp:
        root = Path(tmp)
        archive = root / "source.zip"
        subprocess.run(["git","archive","--format=zip","--output",str(archive),REV+":"+TREE],check=True,cwd=repo)
        with zipfile.ZipFile(archive) as z:
            z.extractall(root)
        (root/"artifacts").mkdir(exist_ok=True)
        (root/"logs"/"check").mkdir(parents=True)
        file = root/"synthetic_core_candidate/runtime/src/store.ts"
        before = file.read_bytes()
        code = before.decode().replace("import {resolve,join,relative}", "import {resolve,join,relative,sep}")
        code = code.replace("target.startsWith(root+'/')","target.startsWith(root+sep)").replace(
            "relative(root,target).split('/')","relative(root,target).split(sep)")
        assert "target.startsWith(root+sep)" in code and "target).split(sep)" in code
        file.write_bytes(code.encode())
        env = {k:v for k,v in os.environ.items() if k.upper() in
               ("SYSTEMROOT","WINDIR","PATH","TEMP","TMP","HOME","USERPROFILE","LOCALAPPDATA")}
        cmd = ["bun","--no-env-file","--no-install","tests/boundary.test.ts",str(root/"logs")+"/check"]
        proc = subprocess.run(cmd,cwd=root,env=env,capture_output=True,timeout=120)
        data = json.loads((root/"logs/check/TEST_RESULTS.json").read_bytes())
        data.update(exit=proc.returncode,revision=REV,command=cmd[:-1]+["<temp>/logs/check"],
                    original=hashlib.sha256(before).hexdigest(),shim=hashlib.sha256(file.read_bytes()).hexdigest())
        (out/"portable.json").write_text(json.dumps(data,indent=2))
        print(data["passed"],data["failed"],[t["error"] for t in data["tests"] if t["status"]=="FAIL"])
        return proc.returncode

if __name__ == "__main__":
    sys.exit(run(Path(sys.argv[1])))
