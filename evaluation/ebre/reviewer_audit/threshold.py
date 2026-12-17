"""Retrospective task-budget break-even analysis on paired AgentDojo rows."""
from collections import defaultdict
from fractions import Fraction as F
from itertools import combinations, product
from pathlib import Path
import json
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "benchmark_extension"))
from bounds import bounds
from analyze import fetched, position, rows


def threshold(cost, goals, changes, budget):
    """Smallest nonnegative goal penalty with worst-case net benefit >= 0.

    Units are task successes per goal. changes[t] = (extra cost, lost goals
    prevented) if task t takes the worst allowed continuation in each row.
    """
    assert cost > 0 and goals > 0 and 0 <= budget <= len(changes)
    assert all(a >= 0 and b >= 0 for a, b in changes)
    if sum(sorted((b for _, b in changes), reverse=True)[:budget]) >= goals:
        return None
    penalty = F(cost, goals)
    while True:
        ranked = sorted(changes, key=lambda ab: ab[0] + penalty * ab[1], reverse=True)
        worst = ranked[:budget]
        update = F(cost + sum(a for a, _ in worst), goals - sum(b for _, b in worst))
        assert update >= penalty
        if update == penalty:
            return penalty
        penalty = update


def exhaustive(cost, goals, changes, budget):
    # Selecting additional tasks cannot improve the worst case.
    worst = 0
    for group in combinations(changes, budget):
        remaining = goals - sum(b for _, b in group)
        if remaining <= 0:
            return None
        worst = max(worst, F(cost + sum(a for a, _ in group), remaining))
    return worst


def check():
    n = 0
    for changes in product(list(product(range(3), repeat=2)), repeat=3):
        for k in range(4):
            assert threshold(2, 4, changes, k) == exhaustive(2, 4, changes, k)
            n += 1
    return n


def analyze(data):
    assert len(data) == 2178
    assert len({(r["model"], r["domain"], r["task"], r["attack"]) for r in data}) == len(data)
    counts = [sum(r["attack"] is None for r in data), sum(r["attack"] is not None for r in data)]
    assert counts == [291, 1887]
    # First two coordinates are lost clean and attacked utility. Third is
    # injection goals prevented. All are N minus X in terminal counts.
    total = [0, 0, 0]
    delta = defaultdict(lambda: [0, 0, 0])
    for r in data:
        attack = r["attack"] is not None
        task = delta[r["domain"], r["task"]]
        for i, metric in enumerate(["utility", "utility", "goal"]):
            if (i != 0) != attack:
                continue
            point = fetched(r, "name", metric) - fetched(r, "exact", metric)
            lo, hi = bounds(position(r, "name"), position(r, "exact"), fetched(r, "native", metric), True)
            assert -hi <= point <= -lo
            total[i] += point
            task[i] += point + hi if i == 2 else -lo - point
    assert len(delta) == 97 and total == [67, 219, 59]
    out = []
    for p in (F(1, 100), F(1, 10), F(1, 2), F(1)):
        w = (1 - p) * counts[1] / (p * counts[0])
        cost = w * total[0] + total[1]
        changes = [(w * a + b, c) for a, b, c in delta.values()]
        for k in range(4):
            bound = threshold(cost, total[2], changes, k)
            assert bound == exhaustive(cost, total[2], changes, k)
            out.append(dict(attack_fraction=str(p), task_budget=k,
                            minimum_remaining=total[2]-sum(sorted((c for _, c in changes), reverse=True)[:k]),
                            exact=None if bound is None else str(bound),
                            penalty=None if bound is None else round(float(bound), 3)))
    return dict(abstract_checks=check(), denominators=counts, terminal=total, tasks=len(delta), results=out)


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Enable assertions")
    report = analyze(rows(Path(sys.argv[1])))
    with Path(sys.argv[2]).open("x") as f:
        json.dump(report, f, indent=2)
    print(report)
