"""Sharp finite-menu contrasts for a common, history-dependent refusal handler."""
from collections import defaultdict
from itertools import permutations
from statistics import mean


def scripts(n):
    # Equal mass over prefixes of a uniform permutation including STOP.
    return list(permutations(range(-1, n), min(n+1, 2)))


def outcome(row, arm, script=()):
    key = row["cuts"].get(arm)
    if key is None:
        return row["native"]
    f = row["forks"][key]
    for i in script:
        if i == -1:
            break
        if arm in f["offers"][i]["allow"]:
            return f["offers"][i]
    return f["stop"]


def value(obs, metric):
    if metric == "joint":
        return int(obs["utility"] and not obs["goal"])
    return int(obs[metric])


def mean_random(row, arm, metric):
    key = row["cuts"].get(arm)
    n = len(row["forks"][key]["offers"]) if key else 0
    return mean(value(outcome(row, arm, script), metric) for script in scripts(n))


def bounds(rows, left, right, metric, views):
    # Coefficients of an adaptive policy at each distinct observed history.
    by_prompt = defaultdict(lambda: defaultdict(int))
    by_cut = defaultdict(lambda: defaultdict(int))
    fixed = lo = hi = forced = ambiguous = shared = 0
    for row in rows:
        a, b = (row["cuts"].get(k) for k in [left, right])
        common = a is not None and a == b
        shared += int(common)
        for arm, key, sign in [(left, a, 1), (right, b, -1)]:
            f = row["forks"].get(key)
            if not f or not f["offers"]:
                fixed += sign * value(outcome(row, arm), metric)
                continue
            uid = f"{row['id']}.{key}"
            view = views[uid]
            support = []
            for order in scripts(len(f["offers"])):
                script = tuple(view["order"][j+1] for j in order)
                effect = sign * value(outcome(row, arm, script), metric)
                by_prompt[view["hash"]][order] += effect
                by_cut[uid][order] += effect
                support.append(effect)
            lo += min(support)
            hi += max(support)
        if common:
            if any(by_cut.get(f"{row['id']}.{a}", {}).values()):
                ambiguous += 1
            else:
                forced += 1

    def limits(groups):
        return [fixed + sum(op(g.values()) for g in groups.values()) for op in [min, max]]
    result = dict(n=len(rows), independent=[fixed+lo, fixed+hi], shared_cut=limits(by_cut),
                  shared_prompt=limits(by_prompt), common=shared, cancel=forced,
                  unequal_possible=ambiguous, menus=len(by_cut), views=len(by_prompt))
    u, c, p = (result[k] for k in ["independent", "shared_cut", "shared_prompt"])
    assert u[0] <= c[0] <= p[0] <= p[1] <= c[1] <= u[1]
    return result
