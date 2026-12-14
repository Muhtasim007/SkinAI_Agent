"""Recompute published counts and timing summaries from the three final HTTP runs."""
import json, statistics, csv, sys
from pathlib import Path

base=Path(__file__).resolve().parent/"evidence"
def load(p):return json.loads(p.read_bytes())
def run(path,mode,n):
    directory=base/path
    assert load(directory/"status.json")=={"mode":mode,"exit":0}
    rows=[json.loads(line) for line in (directory/"run.txt").read_text().splitlines() if line.startswith("{")]
    assert rows[0]["version"]=="8.0.26"
    assert rows[-1]=={"mode":mode,"checks":n,"passed":True}
    cases=[r for r in rows if "check" in r]
    assert len(cases)==len({r["check"] for r in cases})==n
    return cases,rows
def summarize():
    if not __debug__: raise RuntimeError("Requires assertions")
    checks=[]
    samples={1:[],4:[]}
    for j in range(1,4):
        name="replica"+str(j)
        cases,rows=run(name,"replica",19)
        if checks: assert checks==cases
        checks=cases
        assert cases[-2]["codes"]==[200]*6 and cases[-2]["commits"]==1
        assert cases[-1]["codes"]==[200,409] and cases[-1]["commits"]==1
        assert load(base/name/"gate-status.json")["exit"]==0
        with (base/name/"gate/results.csv").open() as f: rc=list(csv.DictReader(f))
        assert len(rc)==7 and all(r["test_passed"]=="true" for r in rc)
        assert sum(r["actual_mutation"]=="true" for r in rc)==1
        assert sum(r["gate_violation"]=="true" for r in rc)==0
        for workers,groups in samples.items():
            [values]=[r["approval_ms"] for r in rows if r.get("workers")==workers]
            assert len(values)==8 and all(v>0 for v in values)
            groups.append(values)
    run("single","standalone",4)
    results={}
    for workers,groups in samples.items():
        times=sorted(t for group in groups for t in group)
        results[str(workers)]={"n":len(times),"min_ms":round(times[0],2),
          "median_ms":round(statistics.median(times),2),"max_ms":round(times[-1],2),
          "by_run_median_ms":[round(statistics.median(g),2) for g in groups]}
    pins=load(base/"bindings1/pins.json")
    assert pins["entries"]==638 and pins["interfaces"]==12 and pins["changed_source_refused"]
    assert pins["passed"]==52 and pins["failed"]==1 and pins["suite_exit"]==1
    original=load(base/"bindings1/tests.json")
    [blocked]=[t for t in original["tests"] if t["status"]=="FAIL"]
    assert "UPSTREAM_SOURCE_BINDING.json" in blocked["error"] and "historical reconciliation" in blocked["name"]
    return dict(backend_runs=3,replica_checks_per_run=len(checks),approval_cases_per_run=7,
      standalone_checks=4,latency=results,source_passed=52,historical_unresolved=1,
      historical_test=blocked["name"],live_provider_requests=0)
if __name__=="__main__":
    data=summarize()
    if "--verify" in sys.argv:assert data==load(base/"summary.json")
    print(json.dumps(data,indent=2))
