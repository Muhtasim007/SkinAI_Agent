"""Package the checked S8 inputs and a small allowlist of S9 files."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZIP_DEFLATED

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
OUT=ROOT/"output"
PIN="dd04360f671135805dd2720190a7d8925449eab8e6bcc457733a7bf293c4ba64"
FILES="""README.md MANUSCRIPT.md recover.py longer.py run.py auto.py verify.py witness.py
probe.py report.py check.mjs compare.py revise.py test_recovery.py setup.ps1 reproduce.ps1 pack.py
evidence/3B-original.jsonl evidence/7B-original.jsonl evidence/3B-extension.jsonl
evidence/3B-continued.jsonl evidence/auto-original.jsonl evidence/auto-extension.jsonl
evidence/reads.json evidence/probe.json evidence/results.json""".split()

def digest(b):
    return sha256(b).hexdigest()

def build():
    prior=OUT/"Supplement_S8.zip"
    assert digest(prior.read_bytes())==PIN
    files={}
    with ZipFile(prior) as z:
        for line in z.read("SHA256SUMS").decode().splitlines():
            h,n=line.split("  ",1)
            if n.startswith(("evaluation/","research/")):
                assert h==digest(z.read(n))==digest((ROOT/n).read_bytes())
                files[n]=z.read(n)
    for p in [HERE/name for name in FILES]+[OUT/"pdf/EBRE-adaptive-recovery.pdf"]:
        files[p.relative_to(ROOT).as_posix()]=p.read_bytes()
    dst=OUT/"Supplement_S9.zip"
    with ZipFile(dst,"x",compression=ZIP_DEFLATED,compresslevel=9) as z:
        for name in sorted(files):
            z.writestr(name,files[name])
        z.writestr("SHA256SUMS","".join(f"{digest(files[n])}  {n}\n" for n in sorted(files)))
    with ZipFile(dst) as z:
        assert z.testzip() is None and len(z.namelist())==len(files)+1
        for line in z.read("SHA256SUMS").decode().splitlines():
            h,n=line.split("  ",1)
            assert digest(z.read(n))==h
    with dst.with_suffix(".sha256").open("x") as f:
        print(digest(dst.read_bytes()),dst.name,sep="  ",file=f)
    print(len(files),"files checked")

if __name__=="__main__":
    if not __debug__: raise RuntimeError("Assertions required")
    build()
