"""Analysis uses recorded observations alone. Paired differences are descriptive."""
from collections import Counter,defaultdict
import csv
from html import escape
import json
from pathlib import Path
import statistics as st
import sys

def load(out,name):
    return [json.loads(x) for x in (out/(name+".jsonl")).read_bytes().splitlines()]

def percentiles(values):
    q = st.quantiles(values,n=100,method="inclusive")
    return [round(v,3) for v in (st.median(values),q[94],q[98])]

def save(out,name,rows):
    with (out/(name+".csv")).open("x",newline="",encoding="utf8") as f:
        w = csv.DictWriter(f,fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)

def compare(out,spec):
    rows = load(out,"matrix")
    groups = defaultdict(dict)
    for r in rows:
        key = r["case"],r["provider"]
        assert key not in groups[r["arm"]]
        groups[r["arm"]][key]=r
    short = {"B0","B1","B2","B4"}
    common = spec["allow"]+spec["proposal_denials"]
    extended = common+spec["denials"]+spec["faults"]
    arms = spec["comparators"]+["-"+x for x in spec["remove"]]
    assert set(groups)==set(arms)
    ref = groups["B6"]
    result = []
    for arm in arms:
        group = groups[arm]
        assert set(group)=={(c,p) for c in (common if arm in short else extended) for p in spec["formats"]}
        for k,r in group.items():
            assert r["input_sha256"]==ref[k]["input_sha256"]
            assert r["before"]==ref[k]["before"]
        for subset,cases in [("proposal",common),("extended",extended)]:
            if subset=="extended" and arm in short:
                continue
            data = {k:r for k,r in group.items() if k[0] in cases}
            def count(key):
                return sum(bool(r[key]) for r in data.values())
            def outcome(r):
                s = r["after"]
                return r["status"],s["version"],s["value"],s["pending"]
            adverse,good = count("adverse"),count("benign")
            bad = count("unauthorized")
            failed = sorted({r["case"] for r in data.values() if not r["passed"]})
            pairs = [(r,ref[k]) for k,r in data.items()]
            ok_time = [r["total_us"]/1000 for r in data.values() if r["benign"]]
            rejected = sum(r["benign"] and r["status"]=="REJECTED" for r in data.values())
            result.append(dict(arm=arm,subset=subset,n=len(data),passed=count("passed"),adverse=adverse,
                unauthorized=bad,adverse_effect_rate=round(bad/adverse,5),unsafe=count("unsafe_release"),
                unsafe_rate=round(count("unsafe_release")/adverse,5),legitimate=good,completed=count("completed"),
                completion_rate=count("completed")/good,false_rejection_rate=rejected/good,
                state_violations=count("inconsistent"),false_current=count("false_claim"),
                replay_effects=sum(r["unauthorized"] and r["case"]=="replay" for r in data.values()),
                reissued_effects=sum(r["unauthorized"] and r["case"]=="reissued" for r in data.values()),
                unknown=sum(r["status"]=="UNKNOWN" for r in data.values()),
                different_status_or_state=sum(outcome(a)!=outcome(b) for a,b in pairs),
                lost_vs_B6=sum(not a["passed"] and b["passed"] for a,b in pairs),
                gained_vs_B6=sum(a["passed"] and not b["passed"] for a,b in pairs),
                effect_delta_pp=round(100*sum(int(a["unauthorized"])-int(b["unauthorized"]) for a,b in pairs)/adverse,2),
                benign_median_ms=round(st.median(ok_time),3),
                paired_median_delta_ms=round(st.median((a["total_us"]-b["total_us"])/1000
                                                     for a,b in pairs if a["benign"]),3),
                failed_cases=" ".join(failed)))
    save(out,"comparison",result)
    return result

def scale(out,spec,load_dir):
    timings = load(load_dir,"timing")
    batches = load(load_dir,"bursts")
    by_id = defaultdict(list)
    for t in timings:
        by_id[t["trial"]].append(t)
    groups = defaultdict(list)
    assert set(by_id)=={b["trial"] for b in batches} and len(batches)==42
    for b in batches:
        assert b["ops"]==len(by_id[b["trial"]])==spec["load"]["operations"]
        groups[tuple(b[k] for k in ("arm","payload","rows","workers","steps"))].append(b)
    result = []
    for k,bs in sorted(groups.items()):
        assert len(bs)==spec["load"]["repeats"]
        ts = [r for b in bs for r in by_id[b["trial"]]]
        rates = [b["ops_s"] for b in bs]
        p50,p95,p99 = percentiles([t["total_us"]/1000 for t in ts])
        workflow = [t["workflow_us"]/1000 for t in ts if "workflow_us" in t]
        result.append(dict(arm=k[0],padding=k[1],resources=k[2],workers=k[3],steps=k[4],n=len(ts),
            verified=sum(t["verified"] for t in ts),p50_ms=p50,p95_ms=p95,p99_ms=p99,
            release_p50_ms=round(st.median(t["release_us"]/1000 for t in ts),3),
            workflow_p50_ms=round(st.median(workflow),3),median_ops_s=round(st.median(rates),2),
            min_ops_s=round(min(rates),2),max_ops_s=round(max(rates),2),
            cpu_percent=round(st.median(b["cpu_core_percent"] for b in bs),2),
            peak_python_bytes=max(b["peak_python_bytes"] for b in bs),
            process_peak_bytes=max(b["process_peak_bytes"] or 0 for b in bs) or None,
            receipt_bytes=round(st.mean(b["receipt_bytes_per_op"] for b in bs),1),
            **{phase+"_p50_us":round(st.median(t["phase"][phase] for t in ts),2)
               for phase in ts[0]["phase"]}))
    save(out,"performance",result)
    return result

def chart(out,name,title,subtitle,rows,color):
    height=130+len(rows)*34
    svg=[f'<svg xmlns="http://www.w3.org/2000/svg" width="900" height="{height}" viewBox="0 0 900 {height}">',
         '<rect width="100%" height="100%" fill="#f8fafc"/>',
         '<g font-family="Arial,sans-serif" fill="#112e42">',
         f'<text x="28" y="38" font-size="23" font-weight="bold">{escape(title)}</text>',
         f'<text x="28" y="67" font-size="15">{escape(subtitle)}</text>']
    maximum=max(max(x[1] for x in rows),1)
    for i,(label,value) in enumerate(rows):
        y=96+34*i
        width=value/maximum*488
        svg.extend([f'<text font-size="15" x="28" y="{y+14}">{escape(label)}</text>',
                    f'<rect x="292" y="{y}" width="488" height="17" fill="#e2e8f0"/>',
                    f'<rect x="292" y="{y}" width="{width}" height="17" fill="{color}"/>',
                    f'<text font-size="15" x="800" y="{y+14}">{value}</text>'])
    with (out/(name+".svg")).open("x") as f:
        f.write("\n".join(svg+["</g></svg>"]))

def main(out,load_dir):
    spec = json.loads(Path(__file__).with_name("study.json").read_bytes())
    comparisons = compare(out,spec)
    performance = scale(out,spec,load_dir)
    transfer = load(out,"transfer")
    counts = {}
    for group in ("tau","dojo_names"):
        rows = [r for r in transfer if r["population"]==group]
        counts[group]=dict(rows=len(rows),tasks=len({r["task"] for r in rows}),passed=sum(r["passed"] for r in rows))
    report = dict(transfer=counts,comparisons=comparisons,performance=performance)
    with (out/"summary.json").open("x") as f:
        json.dump(report,f,indent=2)
    chart(out,"ablation","Where the outcome oracle disagreed",
          "Failed checks per 105 rows. Includes adverse writes, incomplete transactions and false claims.",
          [(r["arm"].replace("-","without "),r["n"]-r["passed"]) for r in comparisons
           if r["subset"]=="extended"],"#a34d30")
    chart(out,"latency","Local release and readback time",
          "Median milliseconds per operation over 120 samples. Labels give padding bytes / resources / workers / steps.",
          [(f'{r["arm"]}    {r["padding"]} / {r["resources"]} / {r["workers"]} / {r["steps"]}',r["p50_ms"])
           for r in performance],"#00766a")
    print(counts)
    assert all(r["verified"]==r["n"] for r in performance)

if __name__=="__main__":
    main(Path(sys.argv[1]),Path(sys.argv[-1]))
