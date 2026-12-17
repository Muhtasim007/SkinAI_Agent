"""Create and validate the S5 study overlay. No environment files or database binaries."""
import hashlib
from pathlib import Path
import subprocess
import sys
import tempfile
from zipfile import ZipFile, ZIP_DEFLATED

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
BASE=HERE.relative_to(ROOT)
OUT=ROOT/"output"


def build():
    paths=[ROOT/"apps/backend"/f for f in ["src/services/cart-release.ts","src/services/product-writer.ts",
            "tests/product-writer.test.ts","tests/mongo-release.ts","tests/approval-measures.test.ts"]]
    paths+=[HERE.parent/f for f in ["benchmark_extension/intervals.py","benchmark_extension/evidence/summary.csv",
        "benchmark_extension/evidence/drift_sensitivity.csv","reviewer_audit/MANUSCRIPT.md",
        "mongo_extension/README.md","mongo_extension/local.py"]]
    paths.extend([OUT/"pdf/EBRE-replica-study.pdf"])
    for p in HERE.rglob("*"):
        if not p.is_file() or "__pycache__" in p.parts:
            continue
        if p.name!=".gitattributes" and p.suffix not in {".md",".ts",".py",".json",".txt",".jsonl",".csv",".svg",".patch"}:
            raise RuntimeError(str(p))
        paths.append(p)
    target=OUT/"Supplement_S5.zip"
    with tempfile.TemporaryDirectory(dir=OUT) as directory:
        work=Path(directory)
        archive=work/target.name
        manifest=[]
        with ZipFile(archive,"w",ZIP_DEFLATED) as z:
            for p in sorted(paths):
                name=p.relative_to(ROOT).as_posix()
                if not p.resolve().is_relative_to(ROOT):
                    raise ValueError(name)
                data=p.read_bytes()
                z.writestr(name,data)
                manifest.append(hashlib.sha256(data).hexdigest()+"  "+name+"\n")
            z.writestr("MANIFEST.sha256","".join(manifest))
        with ZipFile(archive) as z:
            if z.testzip() or len(set(z.namelist())) != len(paths)+1:
                raise ValueError("Corrupt package")
            z.extractall(work)
        for line in (work/"MANIFEST.sha256").read_text().splitlines():
            digest,filename=line.split("  ",1)
            if hashlib.sha256((work/filename).read_bytes()).hexdigest()!=digest:
                raise ValueError(filename)
        for script in ("analyze.py","revise.py"):
            subprocess.run([sys.executable,"-X","utf8","-B",BASE/script],cwd=work,
                           check=True,stdout=subprocess.DEVNULL)
        if (work/BASE/"MANUSCRIPT.md").read_bytes()!=(HERE/"MANUSCRIPT.md").read_bytes():
            raise ValueError("Manuscript regeneration differs")
        archive.replace(target)
    digest=hashlib.sha256(target.read_bytes()).hexdigest()
    target.with_suffix(".sha256").write_bytes(f"{digest}  {target.name}\n".encode())
    print(len(paths),"payload files, analysis and manuscript regeneration verified", digest)


if __name__=="__main__":
    build()
