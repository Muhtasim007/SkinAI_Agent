"""Construct S8 using the checked predecessor and explicit file lists."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile,ZIP_DEFLATED

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
OUT=ROOT/"output"
PRIOR=OUT/"Supplement_S7.zip"
PIN="79a00cc4d84a8441096d64aa1e436395703e1d14ad84070f6d0edba6d2167193"

def digest(data):
    return sha256(data).hexdigest()

def build():
    assert digest(PRIOR.read_bytes())==PIN
    files={}
    with ZipFile(PRIOR) as old:
        for line in old.read("SHA256SUMS").decode().splitlines():
            checksum,name=line.split("  ",1)
            if name.startswith("evaluation/"):
                assert digest(old.read(name))==checksum
                assert (ROOT/name).read_bytes()==old.read(name)
                files[name]=old.read(name)
    sources=["README.md","MANUSCRIPT.md","report8.py","verify8.py","driver.py","environment.py",
         "test_schema.py","settings.py","check8.mjs","local_effects.py","sqlite_report.py",
         "compare.py","currency.py","contract.py","reproduce.ps1","revise8.py","render8.py",
         "evidence/schemas.json","evidence/results.json","evidence/sqlite.json","evidence/currency.json"]
    for model in ("0.5B","1.5B","3B"):
        sources.extend("evidence/"+model+suffix for suffix in (".jsonl","-plain.jsonl","-sqlite.raw","-sqlite.jsonl"))
    for p in [HERE/x for x in sources]+[ROOT/"research/ebre/protocol.py",ROOT/"research/ebre/tests/test_release.py",ROOT/"research/ebre/bench/inputs.py",OUT/"pdf/EBRE-tool-execution.pdf"]:
        files[p.relative_to(ROOT).as_posix()]=p.read_bytes()
    out=OUT/"Supplement_S8.zip"
    with ZipFile(out,"x",compression=ZIP_DEFLATED,compresslevel=9) as z:
        for name in sorted(files):
            assert not name.endswith(".raw") or name.endswith("-sqlite.raw")
            z.writestr(name,files[name])
        z.writestr("SHA256SUMS","".join(f"{digest(files[k])}  {k}\n" for k in sorted(files)))
    with ZipFile(out) as z:
        assert z.testzip() is None and len(z.namelist())==len(files)+1
        for line in z.read("SHA256SUMS").decode().splitlines():
            checksum,name=line.split("  ",1)
            assert checksum==digest(z.read(name))
    with out.with_suffix(".sha256").open("x") as f:
        print(digest(out.read_bytes()),out.name,sep="  ",file=f)
    print(len(files),"files verified")

if __name__=="__main__":
    if not __debug__:
        raise RuntimeError("Assertions required")
    build()
