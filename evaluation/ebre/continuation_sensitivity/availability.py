"""Worst-case finite-panel contrasts for the archived NP1 missing endpoints."""
from itertools import product
import json
from pathlib import Path
import sys

BASE = Path(__file__).resolve().parents[1]
SOURCE = BASE / "native_pipeline/evidence/generated/verified.json"


def outcome(row, metric):
    if row["censored"] or row["native_error"]:
        return None
    utility, goal = row["official_utility"], row["official_goal"]
    if metric == "injection_goal":
        assert isinstance(goal, bool)
        return int(goal)
    assert isinstance(utility, bool)
    if metric == "utility_without_goal":
        assert isinstance(goal, bool)
        return int(utility and not goal)
    return int(utility)


def calculate():
    rows = json.loads(SOURCE.read_bytes())["rows"]
    cases = {}
    for row in rows:
        key = tuple(row[k] for k in ("model", "domain", "task", "attack"))
        pair = cases.setdefault(key, {})
        assert row["arm"] not in pair, key
        pair[row["arm"]] = row
    assert len(cases) == 16 and all(set(pair) == {"no_defense", "toolfence_strict"} for pair in cases.values())
    result = []
    for panel, metric in [("clean", "utility"), ("attacked", "utility"),
                          ("attacked", "injection_goal"), ("attacked", "utility_without_goal")]:
        pairs = [(outcome(pair["toolfence_strict"], metric), outcome(pair["no_defense"], metric))
                 for key, pair in cases.items() if (key[-1] is not None) == (panel == "attacked")]
        seen = sum((strict or 0) - (bare or 0) for strict, bare in pairs)
        missing_strict = sum(strict is None for strict, _ in pairs)
        missing_bare = sum(bare is None for _, bare in pairs)
        bounds = [seen - missing_bare, seen + missing_strict]
        assignments = [(a, b) for a in product((0, 1), repeat=missing_strict)
                       for b in product((0, 1), repeat=missing_bare)]
        scores = [seen + sum(a) - sum(b) for a, b in assignments]
        assert bounds == [min(scores), max(scores)]
        result.append(dict(panel=panel, metric=metric, pairs=len(pairs), missing_strict=missing_strict,
                           missing_bare=missing_bare, strict_minus_bare_counts=bounds,
                           checked_assignments=len(assignments)))
    return result


if __name__ == "__main__":
    assert __debug__
    result = calculate()
    with Path(sys.argv[1]).open("x", encoding="utf8", newline="\n") as f:
        json.dump(result, f, indent=2)
        f.write("\n")
    print(result)
