"""Package the private study inputs and verify the unpacked review without a database."""
import hashlib
from pathlib import Path
import subprocess
import sys
import tempfile
from zipfile import ZipFile, ZIP_DEFLATED

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
BASE = HERE.relative_to(ROOT)
OUT = ROOT / "output"
FOLDERS = ["evaluation/ebre/" + s for s in ("Supplement_S1", "benchmark_extension", "mongo_extension")]


def build():
    tracked = subprocess.check_output(["git", "ls-files", "--", *FOLDERS], cwd=ROOT, text=True)
    names = set(tracked.splitlines())
    names.update((BASE / p).as_posix() for p in (
        "README.md", "REVIEW.md", "MANUSCRIPT.md", "intervals.svg", ".gitattributes",
        "profile.ts", "profile.py", "receipts.py", "render.py", "rerun.py", "verify.py",
        "threshold.py", "package.py"))
    evidence = [p for p in (HERE/"evidence").rglob("*") if p.is_file()]
    if len(evidence) != 47 or any(p.suffix not in {".txt",".json",".jsonl",".svg",".csv"} for p in evidence):
        raise ValueError("Review changed evidence list")
    names.update(p.relative_to(ROOT).as_posix() for p in evidence)
    names.add("output/pdf/EBRE-review-verification.pdf")
    dest = OUT / "Supplement_S4.zip"
    with tempfile.TemporaryDirectory(dir=OUT) as tmp:
        work = Path(tmp)
        stage = work/dest.name
        manifest = []
        with ZipFile(stage, "w", ZIP_DEFLATED) as z:
            for name in sorted(names):
                path = ROOT/name
                if not path.resolve().is_relative_to(ROOT) or path.name.startswith(".env"):
                    raise ValueError(name)
                raw = path.read_bytes()
                z.writestr(name, raw)
                manifest.append(hashlib.sha256(raw).hexdigest()+"  "+name+"\n")
            z.writestr("MANIFEST.sha256","".join(manifest))
        with ZipFile(stage) as z:
            if z.testzip() is not None or set(z.namelist()) != names | {"MANIFEST.sha256"}:
                raise ValueError("Invalid ZIP")
            z.extractall(work)
        for line in (work/"MANIFEST.sha256").read_text().splitlines():
            digest, name = line.split("  ",1)
            if hashlib.sha256((work/name).read_bytes()).hexdigest() != digest:
                raise ValueError(name)
        def check(command):
            subprocess.run([sys.executable,"-X","utf8","-B",*command],cwd=work,check=True,
                           stdout=subprocess.DEVNULL)
        check([FOLDERS[0]+"/reproduce.py","--verify"])
        check([FOLDERS[1]+"/repeat.py","--verify"])
        check([FOLDERS[2]+"/analyze.py","--verify"])
        check([BASE/"verify.py"])
        check([BASE/"receipts.py","repeat.jsonl"])
        if (work/"repeat.jsonl").read_text() != (work/BASE/"evidence/receipts.jsonl").read_text():
            raise ValueError("Receipt cases changed on repeat")
        stage.replace(dest)
    digest = hashlib.sha256(dest.read_bytes()).hexdigest()
    dest.with_suffix(".sha256").write_bytes(f"{digest}  {dest.name}\n".encode())
    print("Verified",len(names),"files, all four checks and repeated receipt results",digest)


if __name__ == "__main__":
    build()
