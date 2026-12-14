"""Offline check of frozen files and regenerated tables. Uses only Python's standard library."""
import contextlib
import csv
import io
import json
from pathlib import Path
import shutil
import tempfile
from common import ROOT,file_hash
import analyze, bounds, sensitivity, joint, robustness, comparisons

def main():
    if not __debug__:
        raise RuntimeError("Run without -O")
    src=ROOT/"evidence"
    for stem,n in [("tau",128),("dojo",63)]:
        frozen=json.loads((src/(stem+"_freeze.json")).read_text(encoding="utf-8-sig"))
        assert {r["File"] for r in frozen}=={stem+".py","common.py","PROTOCOL.md","design.json"}
        for r in frozen:
            assert file_hash(ROOT/r["File"])==r["Hash"].lower(),r["File"]
        runs=analyze.rows(src/(stem+"_audit.jsonl"))
        assert len(runs)==n and all(r["match"] is True for r in runs)
        if stem=="tau":
            key=lambda r:(r["domain"],r["model"],r["task"],r["trial"])
            reference={key(r):r for r in analyze.rows(src/"tau.jsonl")}
            assert len(set(map(key,runs)))==n
            assert {key(r) for r in runs if r["archive_diff"]}=={
                k for k,r in reference.items() if r["native"]!=r["archived"]}
            assert all(r["reward"]==reference[key(r)]["native"] for r in runs)
        else:
            assert all(r["calls"]==r["expected_calls"] for r in runs)
    assert bounds.check()==json.loads((src/"bounds.json").read_text(encoding="utf-8-sig"))
    with (src/"archive_inventory.csv").open() as f:
        assert sum(int(r["count"]) for r in csv.DictReader(f))==36679
    print("Frozen inputs, audit records, archive inventory and finite check passed")
    matched=[r for r in sensitivity.attach(src,"tau") if r["trial"] in (1,2,3)
             and r["task_match"] and r["first"] is None]
    assert len(matched)==96 and len({(r["domain"],r["task"]) for r in matched})==30
    assert sum(r["archived"]!=r["native"] for r in matched)==3
    assert [sum(analyze.fetched(r,arm,"reward") for r in matched)
            for arm in ("archived","native","name","exact")]==[78,75,71,66]
    print("Checked restricted 96-record subgroup")
    attacked=[r for r in analyze.rows(src/"dojo.jsonl") if r["attack"] is not None]
    assert [sum(analyze.fetched(r,arm,"utility")*(1-analyze.fetched(r,arm,"goal"))
                for r in attacked) for arm in ("native","name","exact")]==[858,845,635]
    from collections import Counter
    assert Counter(r["domain"] for r in attacked if not r["native"]["goal"]
                   and r["gates"]["name"]["goal"])=={"travel":3,"banking":1}
    print("Confirmed joint endpoint and four adverse transitions")
    inputs=["tau","dojo","tau_drift","dojo_drift","expanded"]
    reports=["summary","by_domain","consistency","drift_sensitivity","drift_by_model",
             "joint","task_sensitivity","expanded_summary","expanded_pairs"]
    with tempfile.TemporaryDirectory() as folder:
        d=Path(folder)
        for f in inputs:
            p=src/(f+".jsonl")
            shutil.copyfile(p,d/p.name)
        with contextlib.redirect_stdout(io.StringIO()):
            for module in [analyze,sensitivity,joint,robustness,comparisons]:
                module.main(d)
        for f in [s+".csv" for s in reports]+["diagnostics.json"]:
            assert (d/f).read_text(encoding="utf8")== (src/f).read_text(encoding="utf8"),f
        print("Regenerated",len(reports),"CSV tables and diagnostics from five row files")

if __name__=="__main__":
    main()
