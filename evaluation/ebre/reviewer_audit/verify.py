"""Check a fresh review against the immutable reference rows. Only S1 timings vary."""
from collections import Counter
import csv
from hashlib import sha256
import json
import math
from pathlib import Path
from statistics import median
import sys
from threshold import analyze, rows

HERE = Path(__file__).resolve().parent
S1 = HERE.parent / "Supplement_S1/results"
S2 = HERE.parent / "benchmark_extension/evidence"
S3 = HERE.parent / "mongo_extension/evidence"


def read(p):
    return json.loads(p.read_bytes())


def records(p):
    return [json.loads(line) for line in p.read_bytes().splitlines() if line.startswith(b"{")]


def compare(a, b, n, omit=()):
    def fingerprint(path):
        data = rows(path)
        assert len(data) == n, path
        for row in data:
            for key in omit:
                del row[key]
        return sorted(json.dumps(r, sort_keys=True) for r in data)
    left, right = fingerprint(a), fingerprint(b)
    if left != right:
        raise ValueError(f"{a.name} has {sum((Counter(left)-Counter(right)).values())} different records")
    return {"rows":n,"canonical_sha256":sha256("\n".join(left).encode()).hexdigest()}


def profile(path):
    data = records(path)
    assert [r["mongo"] for r in data if "mongo" in r] == ["8.0.26"]*4
    assert sum(r == {"complete":True} for r in data) == 4
    samples = [r for r in data if r.get("block",-1) >= 0]
    assert len(samples) == 36
    out = []
    for workers in (1, 4, 8):
        for op in ("direct", "stage", "approve"):
            group = [r for r in samples if r["workers"] == workers and r["op"] == op]
            assert [r["block"] for r in group] == [0,1,2,3]
            for r in group:
                assert len(r["ms"]) == 8 and all(0 < m <= r["wall"] for m in r["ms"])
                assert r["carts"] == (0 if op == "stage" else 8)
                assert r["receipts"] == (8 if op == "approve" else 0)
            vals = sorted(m for r in group for m in r["ms"])
            out.append(dict(op=op, workers=workers, n=len(vals), p50_ms=round(median(vals),2),
                p95_ms=round(vals[math.ceil(.95*len(vals))-1],2),
                median_ops_s=round(median(8000/r["wall"] for r in group),2),
                bun_cpu_ms_per_op=round(sum(r["cpu_us"] for r in group)/32000,2),
                bun_max_sample_mib=round(max(r["bun_rss_bytes"] for r in group)/2**20,1),
                mongo_max_sample_mb=max(r["mongo_resident_mb"] for r in group)))
    return out


def verify(d):
    matched = {}
    for label, ref, n in [("dojo", S2, 2178), ("tau", S2, 1980),
                          ("matrix", S1, 1545), ("transfer", S1, 60)]:
        path = Path(label+".jsonl")
        matched[label] = compare((d if ref == S2 else d/"sqlite") / path, ref/path, n,
                                 ("phase_us","total_us") if label == "matrix" else ())
    assert read(d/"sqlite/formal.json") == read(S1/"formal.json")
    for name, count in (("stages", 10), ("local_replay", 32)):
        matched[name] = compare(d/(name+".jsonl"), S1.parent/"records"/(name+".jsonl"), count)
    for name in ("openai", "anthropic", "gemini"):
        assert read(d/"sqlite"/(name+".json"))["status"] == "NOT_RUN"
    timing = rows(d/"sqlite/timing.jsonl")
    assert len(timing) == 1680 and all(r["verified"] and r["status"]=="COMMITTED" for r in timing)
    assert len(rows(d/"sqlite/bursts.jsonl")) == 42
    steps = rows(d/"sqlite/commands.jsonl")
    assert len(steps) == 10 and all(r["exit"] == 0 for r in steps)
    for src,ref,n in [("replica","replica1",19),("single","single",4)]:
        a, b = d/src, S3/ref
        assert read(a/"status.json") == read(b/"status.json") and read(a/"status.json")["exit"] == 0
        cases = lambda p: [r for r in records(p/"run.txt") if "workers" not in r]
        assert cases(a) == cases(b) and cases(a)[-1]["checks"] == n and cases(a)[-1]["passed"]
    gate = d/"replica/gate/results.csv"
    assert read(d/"replica/gate-status.json")["exit"] == 0
    with gate.open() as f:
        checks = list(csv.DictReader(f))
    assert len(checks)==7 and all(r["test_passed"]=="true" for r in checks)
    assert sum(r["actual_mutation"]=="true" for r in checks)==1
    assert gate.read_text() == (S3/"replica1/gate/results.csv").read_text()
    pins = read(d/"pins/pins.json")
    assert pins == read(S3/"bindings1/pins.json") and pins["suite_exit"] == 1
    tests = read(d/"pins/tests.json")["tests"]
    failed = [t for t in tests if t["status"]=="FAIL"]
    assert len(tests)==53 and len(failed)==1 and "UPSTREAM_SOURCE_BINDING.json" in failed[0]["error"]
    for name, marker in [("monitor","Ran 7 tests"),("measurement","5 pass"),
                         ("sqlite/tests","Ran 12 tests"),("verify","Regenerated 9 CSV tables")]:
        assert marker in (d/(name+".txt")).read_text(encoding="utf8")
    assert not (d/"types.txt").read_bytes()
    receipt = rows(d/"receipts.jsonl")
    assert len(receipt)==32 and len({(r["case"],r["mac"],r["state"]) for r in receipt})==32
    result = []
    for mac, state in [(True, True), (False, True), (True, False), (False, False)]:
        subset = [r for r in receipt if (r["mac"],r["state"]) == (mac,state)]
        assert len(subset)==8
        result.append(dict(mac=mac, state=state, cases=len(subset),
                           unsupported_history=sum(r["unsupported_history"] for r in subset),
                           unsupported_current=sum(r["unsupported_current"] for r in subset)))
    assert [(c["unsupported_history"],c["unsupported_current"]) for c in result] == [(0,0),(2,1),(0,2),(2,4)]
    return dict(matched=matched, sqlite_ops=len(timing), replica=19, standalone=4, gate=7,
                historical_failure=failed[0]["name"], receipts=result, profile=profile(d/"blocks.txt"),
                sensitivity=analyze(rows(d/"dojo.jsonl")))


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Enable assertions")
    folder = Path(sys.argv[1]) if len(sys.argv)>1 else HERE/"evidence"
    report = verify(folder)
    report_path = folder/"report.json"
    if "--write" in sys.argv:
        with report_path.open("x") as f:
            json.dump(report,f,indent=2)
    else:
        assert report == read(report_path)
    print("Verified row comparisons, database checks, receipt experiment and decision thresholds")
    print(json.dumps(report["profile"],indent=2))
