"""Build a private S3 overlay using an explicit file list and verify the archived bytes."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
OUT = ROOT / "output"
STUDY = HERE.relative_to(ROOT).as_posix()
BACKEND = """middleware/auth models/cart models/cart-receipt models/product models/session
models/pending-agent-action routes/agent-actions services/cart-release services/cart-service
services/pending-agent-action-service scripts/approval-measures scripts/run-approval-gate
scripts/run-architecture-ablation scripts/run-live-agent-benchmark scripts/run-privacy-redteam
scripts/run-product-grounding scripts/run-smoke-tests""".split()
REPORT = ["render.py", "intervals.py", "evidence/summary.csv", "evidence/drift_sensitivity.csv"]
EVIDENCE = """summary.json benchmark-checks.txt measure-tests.txt monitor.txt transactions.txt
tsc1.txt types.txt bindings1/pins.json bindings1/tests.json""".split()
for run in ["replica1", "replica2", "replica3", "trial1", "trial2", "trial3", "single", "standalone"]:
    EVIDENCE.extend(run + "/" + name for name in ["run.txt", "startup.txt", "status.json"])
    if run.startswith("replica") or run == "trial3":
        EVIDENCE.extend(run + "/" + name for name in [
            "gate-run.txt", "gate-status.json", "gate/results.csv", "gate/summary.json"])


def build():
    names = ["apps/backend/src/" + n + ".ts" for n in BACKEND]
    names.extend(["apps/backend/tests/approval-measures.test.ts", "apps/backend/tests/mongo-release.ts",
                  "research/MONGODB_VERIFICATION.md", "research/review_verification/offline_app.py",
                  "output/pdf/EBRE-MongoDB-revision.pdf"])
    names.extend("evaluation/ebre/benchmark_extension/" + n for n in REPORT)
    names.extend(STUDY + "/" + n for n in [
        "README.md", "MANUSCRIPT.md", ".gitattributes", "analyze.py", "bindings.py",
        "local.py", "package.py", "portable-paths.ts", "intervals.svg"])
    names.extend(STUDY + "/evidence/" + n for n in EVIDENCE)
    files = {name: (ROOT / name).read_bytes() for name in sorted(names)}
    manifest = "".join(sha256(data).hexdigest() + "  " + name + "\n" for name, data in files.items())
    archive = OUT / "Supplement_S3.zip"
    with tempfile.TemporaryDirectory(dir=OUT) as tmp:
        stage = Path(tmp) / archive.name
        with ZipFile(stage, "w", compression=ZIP_DEFLATED) as z:
            for name, data in files.items():
                z.writestr(name, data)
            z.writestr("MANIFEST.sha256", manifest)
        with ZipFile(stage) as z:
            if set(z.namelist()) != set(files) | {"MANIFEST.sha256"} or z.testzip():
                raise ValueError("Unexpected or damaged archive entries")
            for row in z.read("MANIFEST.sha256").decode().splitlines():
                digest, name = row.split("  ", 1)
                if sha256(z.read(name)).hexdigest() != digest:
                    raise ValueError(name)
            z.extractall(tmp)
        subprocess.run([sys.executable, "-X", "utf8", "-B", STUDY + "/analyze.py", "--verify"],
                       cwd=tmp, check=True)
        stage.replace(archive)
    digest = sha256(archive.read_bytes()).hexdigest()
    archive.with_suffix(".sha256").write_bytes(f"{digest}  {archive.name}\n".encode())
    print(len(files), "payloads verified", digest)


if __name__ == "__main__":
    build()
