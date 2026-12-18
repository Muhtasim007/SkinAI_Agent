"""Assemble a private review archive from the verified Git checkout and its check record."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[3]
TAG = "pipeline-audit-2026-12-18"
HISTORY = "research_recovery/current_repository_state_audit_20261127_001/CHECKS/"
PATHS = ["evaluation/ebre", "apps/backend/src", "apps/backend/tests", "apps/backend/package.json",
         "apps/backend/tsconfig.json", "package.json", "bun.lock", "research/*.md",
         HISTORY+"RUN004_RECOUNT.json", HISTORY+"RUN004_STATE_RECOUNT.json",
         "output/Supplement_S?.zip", "output/Supplement_S?.sha256",
         "output/pdf/EBRE-supervisor-revision.pdf"]


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT).decode("utf8").strip()


def digest(data):
    return hashlib.sha256(data).hexdigest()


def package(output):
    sha = git("rev-parse",TAG+"^{commit}")
    assert git("rev-parse","HEAD") == sha
    assert not git("status","--porcelain","--untracked-files=no")
    record = output/"pipeline-verification.json"
    verified = json.loads(record.read_bytes())
    assert verified["sha"] == sha and verified["clean"] and verified["kind"] == "git"
    assert verified["fr1_match"] and verified["pdf_sha256"] == digest((ROOT/"output/pdf/EBRE-supervisor-revision.pdf").read_bytes())
    assert all(job["exit"] == 0 for job in verified["commands"])
    paths = git("ls-files","-z","--",*PATHS).rstrip("\0").split("\0")
    assert len([p for p in paths if p.endswith(".zip") and p.startswith("output/")]) == 9
    assert not any(Path(p).name.startswith(".env") for p in paths)
    manifest = dict(tag=TAG,commit=sha,files={})
    target = output/"SkinAgent-pipeline-review.zip"
    with zipfile.ZipFile(target,"x",compression=zipfile.ZIP_DEFLATED) as archive:
        for path in sorted(paths + ["output/pipeline-verification.json"]):
            data = (record if path == "output/pipeline-verification.json" else ROOT/path).read_bytes()
            manifest["files"][path] = digest(data)
            archive.writestr(path,data)
        content = json.dumps(manifest,indent=2).encode()
        archive.writestr("MANIFEST.json",content)
    with zipfile.ZipFile(target) as archive:
        assert archive.testzip() is None
        for path, expected in manifest["files"].items():
            assert digest(archive.read(path)) == expected
    (output/"pipeline-manifest.json").write_bytes(content)
    target.with_suffix(".sha256").write_text(digest(target.read_bytes())+"  "+target.name+"\n")
    print(sha,len(paths),"tracked files plus verification record and manifest")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Assertions required")
    package(Path(sys.argv[1]).resolve())
