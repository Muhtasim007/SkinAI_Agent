"""Build a private, reproducible archive from this directory and the revised PDF."""
from pathlib import Path
from common import ROOT, file_hash
import subprocess
import sys
import zipfile

def package(out):
    out=out.resolve()
    pdf=out/"pdf/EBRE-benchmark-revision.pdf"
    target=out/"Supplement_S2.zip"
    sha=target.with_suffix(".sha256")
    manifest=ROOT/"MANIFEST.sha256"
    if target.exists() or sha.exists() or manifest.exists():
        raise FileExistsError("Use a new output and source copy, excluding the old manifest")
    if not pdf.is_file():
        raise FileNotFoundError(pdf)
    files=sorted(p for p in ROOT.rglob("*") if p.is_file() and "__pycache__" not in p.parts)
    for p in files:
        rel=p.relative_to(ROOT)
        if (rel.parent not in (Path("."),Path("evidence")) or
            p.suffix not in (".csv",".json",".jsonl",".md",".py",".txt",".svg",".lock")
            and p.name!=".gitattributes"):
            raise ValueError(rel)
    subprocess.run([sys.executable,"-X","utf8","-B","verify_results.py"],cwd=ROOT,check=True)
    with manifest.open("x",encoding="utf8",newline="\n") as f:
        for path in files:
            print(file_hash(path)+"  "+path.relative_to(ROOT).as_posix(),file=f)
    with zipfile.ZipFile(target,"x",compression=zipfile.ZIP_DEFLATED) as z:
        for path in files+[manifest,pdf]:
            rel=path.relative_to(ROOT).as_posix() if path!=pdf else path.name
            zi=zipfile.ZipInfo("benchmark_extension/"+rel,(2026,12,14,0,0,0))
            zi.create_system=3
            zi.external_attr=0o100644<<16
            z.writestr(zi,path.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
    with zipfile.ZipFile(target) as z:
        assert z.testzip() is None
    with sha.open("x",encoding="ascii",newline="\n") as f:
        print(file_hash(target)+"  "+target.name,file=f)
    print(len(files),"manifest entries plus manifest and manuscript PDF")
    print(sha.read_text())

if __name__=="__main__":
    package(Path(sys.argv[1]))
