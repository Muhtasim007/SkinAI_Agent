"""Relax the common handler on k episodes or complete tasks. Fixed replay outcomes."""
from collections import Counter
from support import bounds
from infer import read


def threshold(start, gains):
    if start >= 0:
        return dict(k=0, attained=start)
    level = start
    for k,gain in enumerate(sorted(gains, reverse=True), 1):
        level += gain
        if level >= 0:
            return dict(k=k, previous=level-gain, attained=level)
    return dict(k=None, attained=level)


def budget(rows, views, metric):
    gains = []
    tasks = Counter()
    start = 0
    for r in rows:
        support = bounds([r],"X","N",metric,views)
        upper = support["shared_cut"][1]
        gain = support["independent"][1] - upper
        gains.append(gain)
        tasks[(r["domain"],r["task"])] += gain
        start += upper
    return dict(start=start, maximal=start+sum(gains), tasks=threshold(start,tasks.values()),
                episodes=threshold(start,gains), positive_gains=sum(x>0 for x in gains))


def extensions(rows,views,ref,groups):
    aligned = []
    for row, drift in zip(rows, read(ref/"dojo_drift.jsonl"), strict=True):
        assert all(row[k] == drift[k] for k in ("domain","model","task","attack","calls"))
        # If either arm continues, require all replies. A refused call returns no reply.
        end = max(int(row["cuts"].get(a,row["calls"])) for a in ["N","X"])
        if drift["first"] is None or drift["first"] >= end:
            aligned.append(row)
    res = {}
    for label,attacked,metric in groups:
        full = [r for r in rows if bool(r["attack"]) == attacked]
        kept = [r for r in aligned if bool(r["attack"]) == attacked]
        res[label] = dict(budget=budget(full,views,metric),
                          aligned=bounds(kept,"X","N",metric,views))
    return res
