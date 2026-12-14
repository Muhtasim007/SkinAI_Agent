"""Build a private, deterministic archive from an explicit research-only allowlist."""
import hashlib
from pathlib import Path
import zipfile
from freeze import ROOT

DOCS = """BASELINE_METHODOLOGY BASELINE_STATUS EXPERIMENT_PROTOCOL FINAL_IMPLEMENTATION_REPORT
FORMAL_MODEL IMPLEMENTATION_PLAN MANUSCRIPT_REVISION NOVELTY_ANALYSIS PROGRESS REPOSITORY_AUDIT
REVIEWER_RESPONSE REVIEWER_TRACEABILITY SAFETY_PROPERTIES SECURITY_ANALYSIS THREAT_MODEL""".split()

def sha(data):
    return hashlib.sha256(data).hexdigest()

def manifest(items):
    return "".join(f"{sha(b)}  {p}\n" for p,b in sorted(items.items())).encode()

def build():
    repo = ROOT.parents[2]
    folders = ["baseline","bench","data","extension","formal","load_results","records","results","tests","vendor"]
    paths = [p for p in ROOT.iterdir() if p.is_file() and p.suffix in (".py",".md",".lock",".json")]
    paths.append(ROOT/"Dockerfile")
    paths.extend(p for d in folders for p in (ROOT/d).rglob("*") if p.is_file() and "__pycache__" not in p.parts)
    files = {}
    for p in paths:
        if p.is_symlink() or p.suffix not in ("",".py",".txt",".json",".jsonl",".md",".svg",".lock",".csv",".log"):
            raise ValueError(p)
        files[p.relative_to(ROOT).as_posix()] = p.read_bytes()
    (ROOT/"MANIFEST.sha256").write_bytes(manifest(files))
    for doc in DOCS:
        files["research/"+doc+".md"] = (repo/"research"/(doc+".md")).read_bytes()
    files["research/EBRE-revision.pdf"] = (repo/"output/pdf/EBRE-revision.pdf").read_bytes()
    files["MANIFEST.sha256"] = manifest(files)
    dest = repo/"output/Supplement_S1.zip"
    with zipfile.ZipFile(dest,"x") as z:
        for name,blob in sorted(files.items()):
            z.writestr(zipfile.ZipInfo("Supplement_S1/"+name),blob,compress_type=zipfile.ZIP_DEFLATED)
    with zipfile.ZipFile(dest) as z:
        assert z.testzip() is None
        for name,blob in files.items():
            assert z.read("Supplement_S1/"+name)==blob
    (dest.parent/"Supplement_S1.sha256").write_text(sha(dest.read_bytes())+"  "+dest.name+"\n")
    print(len(files),sha(dest.read_bytes()))

if __name__ == "__main__":
    build()
