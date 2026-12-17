"""Build a portable S6 supplement with an allowlist and read the archive back."""
import hashlib
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parents[3]
src = Path("evaluation/ebre/adaptive_study")
base = src.parent/"benchmark_extension"
out = root/"output"
files = [src/x for x in ["README.md","MANUSCRIPT.md","replay.py","infer.py","support.py",
         "test_adaptive.py","separation.py","sensitivity6.py","analyze6.py","defenses.py","bundle.py"]]
files += [src/"evidence"/x for x in ["views.jsonl","branches.jsonl","tau.jsonl","defenses.jsonl",
          "smol.jsonl","qwen.jsonl","separation.jsonl","results.json"]]
files += [base/x for x in ["common.py","dojo.py","tau.py","expanded.py","prepare.py","packages.lock",
          "design.json","intervals.py","PROTOCOL.md","evidence/summary.csv","evidence/drift_sensitivity.csv",
          "evidence/dojo.jsonl","evidence/tau.jsonl","evidence/expanded.jsonl","evidence/dojo_drift.jsonl"]]
files += [src.parent/"replica_study/render.py",Path("output/pdf/EBRE-adaptive-study.pdf")]


def digest(data):
    return hashlib.sha256(data).hexdigest()


if __name__ == "__main__":
    assert __debug__
    target = out/"Supplement_S6.zip"
    manifest = {p.as_posix(): digest((root/p).read_bytes()) for p in files}
    with ZipFile(target, "x", compression=ZIP_DEFLATED, compresslevel=9) as z:
        for name in sorted(manifest):
            z.write(root/name, name)
        z.writestr("SHA256SUMS", "".join(f"{manifest[k]}  {k}\n" for k in sorted(manifest)))
    with ZipFile(target) as z:
        assert z.testzip() is None
        assert set(z.namelist()) == set(manifest) | {"SHA256SUMS"}
        for line in z.read("SHA256SUMS").decode().splitlines():
            expected,name = line.split("  ", 1)
            assert digest(z.read(name)) == expected == manifest[name]
    checksum = digest(target.read_bytes())
    with target.with_suffix(".sha256").open("x") as f:
        print(checksum, target.name, sep="  ", file=f)
    print(len(files),"entries checked",checksum)
