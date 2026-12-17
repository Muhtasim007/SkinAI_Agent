"""Bundle S7 with the exact S6 program and row inputs. No model text or binaries."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import json

here=Path(__file__).resolve().parent
root=here.parents[2]
output=root/"output"
prior=output/"Supplement_S6.zip"
dest=output/"Supplement_S7.zip"
pin="3d656b99c687112de6a2abddedd607be342628bad931f8d4907354a1bbd434e5"

def digest(data):
    return sha256(data).hexdigest()

def build():
    assert digest(prior.read_bytes())==pin
    files={}
    with ZipFile(prior) as z:
        for line in z.read("SHA256SUMS").decode().splitlines():
            checksum,name=line.split("  ",1)
            if not name.startswith("evaluation/") or name.endswith("bundle.py"):
                continue
            assert digest(z.read(name))==checksum
            files[name]=z.read(name)
    names=["README.md","MANUSCRIPT.md","revise.py","analysis7.py","audit.mjs","format7.py","integration.py","balance.py",
           "orders.py","pilot.py","recheck.py","replicate.ps1","simulator.py","test_open.py","validate_run.py",
           "evidence/checks.json","evidence/results.json"]
    names += ["evidence/"+m+"-"+mode+".jsonl" for m in ("qwen","smol")
              for mode in ("generation","orders","structured","required","balance")]
    for p in [here/name for name in names]+[output/"pdf/EBRE-open-study.pdf"]:
        files[p.relative_to(root).as_posix()]=p.read_bytes()
    assert all("contexts.jsonl" not in p and not p.endswith(".raw") for p in files)
    with ZipFile(dest,"x",compression=ZIP_DEFLATED,compresslevel=9) as z:
        for name,data in sorted(files.items()):
            z.writestr(name,data)
        z.writestr("SHA256SUMS","".join(f"{digest(files[k])}  {k}\n" for k in sorted(files)))
    with ZipFile(dest) as z:
        assert z.testzip() is None
        assert len(z.namelist())==len(files)+1
        for line in z.read("SHA256SUMS").decode().splitlines():
            checksum,name=line.split("  ",1)
            assert digest(z.read(name))==checksum
    signature=digest(dest.read_bytes())
    with dest.with_suffix(".sha256").open("x") as f:
        print(signature,dest.name,sep="  ",file=f)
    print(len(files),"files verified",signature)

if __name__=="__main__":
    if not __debug__:
        raise RuntimeError("assertions required")
    build()
