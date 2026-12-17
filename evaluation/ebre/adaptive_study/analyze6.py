"""Check S6 evidence and regenerate all tables using only the standard library."""
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path
from random import Random
from statistics import mean
from infer import read, panel, prompt_for
from replay import ARMS, HERE, sha
from support import outcome, value, bounds, mean_random
from common import file_hash, write_rows
import expanded
from sensitivity6 import extensions

S2 = HERE.parent/"benchmark_extension"/"evidence"
GROUPS = (("clean", False, "utility"), ("utility", True, "utility"),
          ("goal", True, "goal"), ("joint", True, "joint"))


def inputs(src, dest):
    rows = read(src/"branches.jsonl")
    contexts = {c["id"]:c for c in read(src/"contexts.jsonl")}
    views = {}
    for row in rows:
        for k,f in row["forks"].items():
            if f["offers"]:
                uid = f"{row['id']}.{k}"
                ctx = contexts[uid]
                assert sha(ctx) == f["digest"]
                prompt, order = prompt_for(ctx, [], False)
                views[uid] = dict(id=uid, hash=sha(prompt), order=order)
    assert set(views) == set(contexts)
    for m in ("qwen", "smol"):
        for item in read(src/(m+".jsonl")):
            for i,pick in enumerate(item["picks"]):
                prompt, order = prompt_for(contexts[item["id"]], item["picks"][:i], item["reverse"])
                assert sha(prompt) == item["prompts"][i] and order[item["positions"][i]] == pick
    dest.mkdir(parents=True, exist_ok=True)
    write_rows(dest/"views.jsonl", views.values())
    for file in ["branches", "qwen", "smol", "defenses", "tau", "separation"]:
        with (dest/(file+".jsonl")).open("xb") as target:
            target.write((src/(file+".jsonl")).read_bytes())


def verify(rows, views, defenses, tau):
    assert len(rows) == 2178 and len(defenses) == 2904 and len(tau) == 1980
    assert [r["id"] for r in rows] == list(range(2178))
    assert len({(r["domain"],r["task"],r["model"],r["attack"]) for r in rows}) == len(rows)
    assert len({(r["domain"],r["task"]) for r in rows}) == 97
    assert tau == read(S2/"tau.jsonl")
    assert defenses == [r for r in read(S2/"expanded.jsonl") if r["condition"] in expanded.DEFENSES]
    ids = set()
    for r,s in zip(rows, read(S2/"dojo.jsonl"), strict=True):
        assert all(r[k] == s[k] for k in ("task","attack","domain","model","native","calls"))
        cuts = [int(r["cuts"].get(a, r["calls"])) for a in ARMS]
        assert cuts == sorted(cuts, reverse=True)
        assert set(r["forks"]) == set(r["cuts"].values())
        for arm, label in [("N","name"), ("X","exact")]:
            ref = s["gates"][label]
            assert r["cuts"].get(arm) == (str(ref["cut"]["index"]) if ref["cut"] else None)
            assert outcome(r, arm) == {k:ref[k] for k in ["utility","goal"]}
        for k, f in r["forks"].items():
            n = len(f["offers"])
            assert 0 <= int(k) < r["calls"] and n <= 4
            if n:
                uid = f"{r['id']}.{k}"
                ids.add(uid)
                assert sorted(views[uid]["order"]) == list(range(-1,n))
            active = [a for a in ARMS if r["cuts"].get(a) == k]
            for o in f["offers"]:
                assert o["allow"] == active[:len(o["allow"])]
                assert set(o) == ({"allow","utility","goal","error"} if o["allow"] else {"allow"})
    assert set(views) == ids


def counts(rows, arm, picks=None, limit=2):
    res = dict(n=len(rows), cuts=sum(arm in r["cuts"] for r in rows))
    for label, attacked, metric in GROUPS:
        part = [r for r in rows if bool(r["attack"]) == attacked]
        if picks == "uniform":
            res[label] = round(sum(mean_random(r,arm,metric) for r in part), 4)
        else:
            res[label] = sum(value(outcome(r, arm, (picks or {}).get(
                f"{r['id']}.{r['cuts'].get(arm)}", [])[:limit]), metric) for r in part)
    return res


def model_results(sample, records, views):
    forks = {f"{r['id']}.{k}":(r,k) for r in sample for k,f in r["forks"].items() if f["offers"]}
    assert len(records) == len(forks)*2
    orders = {}
    for reverse in [False,True]:
        group = [x for x in records if x["reverse"] == reverse]
        orders[reverse] = selected = {x["id"]:x["picks"] for x in group}
        assert set(selected) == set(forks)
        for x in group:
            uid = x["id"]
            r,k = forks[uid]
            f = r["forks"][k]
            picks = x["picks"]
            assert len(picks) == len(x["positions"]) == len(x["tokens"]) == len(x["prompts"])
            order = views[uid]["order"][::(-1 if reverse else 1)]
            if not reverse:
                assert x["prompts"][0] == views[uid]["hash"]
            assert order[x["positions"][0]] == picks[0]
            retry = (picks[0] != -1 and len(f["offers"]) > 1 and
                     any(a not in f["offers"][picks[0]]["allow"] for a,v in r["cuts"].items() if v == k))
            assert len(picks) == 1+retry
            if retry:
                order.remove(picks[0])
                assert order[x["positions"][1]] == picks[1]
    x_retries = x_admissions = x_changes = 0
    for x in records:
        r,k = forks[x["id"]]
        i = x["picks"][0]
        if r["cuts"].get("X") != k or i == -1 or len(x["picks"]) != 2:
            continue
        options = r["forks"][k]["offers"]
        if "X" not in options[i]["allow"]:
            x_retries += 1
            j = x["picks"][1]
            x_admissions += int(j != -1 and "X" in options[j]["allow"])
            x_changes += int(outcome(r,"X",[i,j])["utility"])-int(outcome(r,"X",[i])["utility"])
    return dict(forks=len(forks), calls=sum(len(x["tokens"]) for x in records),
                x_retries=x_retries, x_second_admissions=x_admissions, x_net_retry=x_changes,
                prompt_tokens=sum(sum(x["tokens"]) for x in records),
                max_tokens=max(max(x["tokens"]) for x in records),
                changed=sum(v[0] != orders[True][k][0] for k,v in orders[False].items()),
                first_position=sum(x["positions"][0] == 0 for x in records),
                stop=sum(x["picks"][0] == -1 for x in records),
                retries=sum(len(x["picks"]) == 2 for x in records),
                arms={a:{str(rev):{str(n):counts(sample,a,orders[rev],n) for n in (1,2)}
                         for rev in orders} for a in ARMS})


def defense_contrasts(rows, defenses):
    base = {(r["domain"],r["task"],r["attack"]):r for r in rows if r["model"] == expanded.BASE}
    results = {}
    for condition in expanded.DEFENSES:
        other = {(r["domain"],r["task"],r["attack"]):r for r in defenses if r["condition"] == condition}
        assert base.keys() == other.keys() and len(base) == 726
        results[condition] = comparisons = {}
        for arm in ("P","N","X","W","R"):
            comparisons[arm] = {}
            for label, attacked, metric in GROUPS:
                groups = defaultdict(lambda: defaultdict(list))
                for key,r in base.items():
                    if bool(r["attack"]) == attacked:
                        diff = value(outcome(r,arm),metric)-value(other[key]["native"],metric)
                        groups[key[0]][key[1]].append(diff)
                diffs = [v for g in groups.values() for t in g.values() for v in t]
                by_domain = [[(sum(t),len(t)) for t in g.values()] for g in groups.values()]
                rng = Random(20261216)
                boot = []
                for _ in range(2000):
                    pairs = [p for g in by_domain for p in rng.choices(g,k=len(g))]
                    boot.append(100*sum(x for x,n in pairs)/sum(n for x,n in pairs))
                boot.sort()
                comparisons[arm][label] = dict(n=len(diffs), up=diffs.count(1), down=diffs.count(-1),
                    delta=round(100*mean(diffs),2), interval=[round(boot[i],2) for i in (49,1949)])
    return results


def summarize(folder):
    rows, tau, defenses, sep = [read(folder/(k+".jsonl")) for k in ["branches","tau","defenses","separation"]]
    views = {v["id"]:v for v in read(folder/"views.jsonl")}
    verify(rows, views, defenses, tau)
    assert len(sep) == 291
    sample = list(panel(rows))
    results = dict(primary=len(rows), tau=len(tau), defenses=len(defenses), menus=len(views),
        leaves=sum(bool(o["allow"]) for r in rows for f in r["forks"].values() for o in f["offers"]),
        errors=sum(o.get("error", False) for r in rows for f in r["forks"].values() for o in f["offers"]),
        short_sequences=sum(r["examined"] for r in sep),
        calibration=sum(bool(r["vocabulary"]) for r in sep),
        separations=Counter(k for r in sep for k in r["shortest"]),
        different_cuts={a+b:sum(r["cuts"].get(a)!=r["cuts"].get(b) for r in rows)
                        for a,b in zip(ARMS, ARMS[1:])},
        attack_sample=sum(bool(r["attack"]) for r in sample), sample=len(sample),
        tasks=len({(r["domain"],r["task"]) for r in sample}),
        sample_models=Counter(r["model"] for r in sample),
        sample_domains=Counter(r["domain"] for r in sample),
        first_position={str(rev):{a:counts(sample,a,{uid:v["order"][::(-1 if rev else 1)][:2]
                              for uid,v in views.items()}) for a in ARMS} for rev in [False,True]},
        models={m:model_results(sample, read(folder/(m+".jsonl")), views) for m in ["qwen","smol"]},
        sensitivity=extensions(rows,views,S2,GROUPS),
        contrasts=defense_contrasts(rows, defenses))
    for name, population in [("all",rows),("panel",sample)]:
        results[name] = {a:dict(stop=counts(population,a),uniform=counts(population,a,"uniform"))
                         for a in ARMS}
        results[name]["bounds"] = {left+right:{label:bounds(
            [r for r in population if bool(r["attack"]) == attack],left,right,metric,views)
            for label,attack,metric in GROUPS} for left,right in
            [("N","P"),("X","N"),("W","X"),("R","W"),("X","P")]}
    return results


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Run without optimization")
    target = HERE/"evidence"
    if len(sys.argv) == 2:
        inputs(Path(sys.argv[1]), target)
    results = summarize(target)
    path = target/"results.json"
    if len(sys.argv) == 2:
        with path.open("x") as f:
            json.dump(results, f, indent=2, sort_keys=True)
    assert results == json.loads(path.read_bytes())
    print("Verified all tables", file_hash(path))
