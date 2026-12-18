"""Repeat the model-free research checks, preserving outputs in a fresh directory."""
import argparse
import csv
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import zipfile

HERE = Path(__file__).resolve().parent
BASE = HERE.parent
ROOT = BASE.parents[1]
PY = [sys.executable, "-X", "utf8", "-B"]


def checked_packages():
    manifest = json.loads((HERE/"supplements.json").read_text())
    assert [item["name"] for item in manifest] == [f"Supplement_S{i}.zip" for i in range(1,10)]
    for entry in manifest:
        p = ROOT / "output" / entry["name"]
        assert hashlib.sha256(p.read_bytes()).hexdigest() == entry["sha256"], p
        assert (p.with_suffix(".sha256").read_text().split()[0] == entry["sha256"])
        with zipfile.ZipFile(p) as archive:
            assert archive.testzip() is None, p
            assert len(archive.infolist()) == entry["entries"]
    print("Verified nine supplement checksums and all ZIP member CRCs.")


def audit(out):
    out.mkdir(parents=True, exist_ok=False)
    jobs = [
        ("formal", "Supplement_S1", ["formal/check.py"]),
        ("release", "Supplement_S1", ["-m","unittest","discover","-s","tests/adversarial","-v"]),
        ("bounds", "benchmark_extension", ["bounds.py"]),
        ("gate", "benchmark_extension", ["-m","unittest","-v","test_gate"]),
        ("benchmark", "benchmark_extension", ["verify_results.py"]),
        ("replica", "replica_study", ["analyze.py"]),
        ("adaptive", "adaptive_study", ["-m","unittest","-v","test_adaptive"]),
        ("open", "open_study", ["-m","unittest","-v","test_open"]),
        ("schema", "schema_study", ["-m","unittest","-v","test_schema"]),
        ("recovery", "recovery_study", ["-m","unittest","-v","test_recovery"]),
        ("recount", "recovery_study", ["report.py"]),
        ("second-recount", "recovery_study", ["node","check.mjs"]),
        ("receipt", "reviewer_audit", ["receipts.py",str(out/"receipt.jsonl")]),
        ("rc1", "release_audit", ["recovery_units.py"]),
        ("grants", "release_audit", ["grants.py"]),
        ("restart", "release_audit", ["restart_model.py"]),
        ("outcomes", "release_audit", ["outcomes.py"]),
    ]
    results = {}
    for label, folder, args in jobs:
        cmd = args if args[0] == "node" else PY + args
        proc = subprocess.run(cmd, cwd=BASE/folder, capture_output=True,
                              env={**os.environ,"PYTHONUTF8":"1"})
        (out/(label+".txt")).write_bytes(proc.stdout + proc.stderr)
        results[label] = proc.returncode
        print(label, proc.returncode, flush=True)
    (out/"status.json").write_text(json.dumps(results, indent=2))
    assert all(code == 0 for code in results.values()), results
    assert json.loads((out/"formal.txt").read_bytes()) == json.loads(
        (BASE/"Supplement_S1/results/formal.json").read_bytes())
    read_rows = lambda path: [json.loads(line) for line in path.read_bytes().splitlines()]
    assert read_rows(out/"receipt.jsonl") == read_rows(BASE/"reviewer_audit/evidence/receipts.jsonl")
    def decisions(path):
        return [{k:v for k,v in r.items() if k not in {"total_us","phase_us"}} for r in read_rows(path)]
    assert decisions(HERE/"evidence/matrix.jsonl") == decisions(BASE/"Supplement_S1/results/matrix.jsonl")
    gate = HERE/"evidence/mp1/gate/results.csv"
    with gate.open() as handle:
        cases = list(csv.DictReader(handle))
    assert len(cases) == 7 and all(r["test_passed"] == "true" for r in cases)
    mp = read_rows_from_log(HERE/"evidence/mp1/run.txt")
    assert {"checks":20,"mode":"replica","passed":True} in mp
    assert {"check":"concurrent application processes and restart","writers":2,"commits":1,"quantity":2} in mp
    assert json.loads((out/"restart.txt").read_bytes()) == json.loads(
        (HERE/"evidence/restart-model.json").read_bytes())
    mp2 = read_rows_from_log(HERE/"evidence/mp2/run.txt")
    assert {"checks":21,"mode":"replica","passed":True} in mp2
    assert {"check":"lost HTTP response after commit and restart","exitCode":73,"commits":1,"quantity":2} in mp2
    with (HERE/"evidence/mp2/gate/results.csv").open() as handle:
        repeat = list(csv.DictReader(handle))
    assert len(repeat) == 7 and all(r["test_passed"] == "true" for r in repeat)
    checked_packages()


def read_rows_from_log(path):
    return [json.loads(line) for line in path.read_bytes().splitlines() if line.startswith(b"{")]


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Run with Python assertions enabled")
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    audit(parser.parse_args().output.resolve())
