"""Sharp scalar contrasts under a bounded number of arm-specific histories."""
import argparse
from collections import defaultdict
import hashlib
from itertools import product
import json
from pathlib import Path
import random
import sys

HERE = Path(__file__).resolve().parent
BASE = HERE.parent
SOURCE = BASE / "adaptive_study"
sys.path.insert(0, str(SOURCE))
from support import bounds, outcome, scripts, value

METRICS = ("utility", "goal", "joint")
PANELS = ("all", "banking", "slack", "travel", "workspace")


def group_scores(rows, views):
    groups = defaultdict(dict)
    occurrences = defaultdict(lambda: {"X": 0, "N": 0})
    fixed = dict.fromkeys(METRICS, 0)
    for row in rows:
        for arm, sign in (("X", 1), ("N", -1)):
            cut = row["cuts"].get(arm)
            fork = row["forks"].get(cut)
            if not fork or not fork["offers"]:
                result = outcome(row, arm)
                for metric in METRICS:
                    fixed[metric] += sign * value(result, metric)
                continue
            view = views[f"{row['id']}.{cut}"]
            history = view["hash"]
            choices = scripts(len(fork["offers"]))
            by_arm = groups[history]
            if arm in by_arm:
                assert set(by_arm[arm]) == set(choices), history
            else:
                by_arm[arm] = {choice: dict.fromkeys(METRICS, 0) for choice in choices}
            occurrences[history][arm] += 1
            for choice in choices:
                order = tuple(view["order"][slot + 1] for slot in choice)
                result = outcome(row, arm, order)
                for metric in METRICS:
                    by_arm[arm][choice][metric] += sign * value(result, metric)
    return groups, occurrences, fixed


def frontier(groups, fixed, occurrences=None):
    curves, witnesses = {}, {}
    eligible = sum(len(parts) == 2 for parts in groups.values())
    for label, extreme, direction in (("lower", min, -1), ("upper", max, 1)):
        total = fixed
        gains = []
        for history, parts in groups.items():
            choices = next(iter(parts.values()))
            assert all(set(arm) == set(choices) for arm in parts.values())
            shared_choice = extreme(sorted(choices), key=lambda c: sum(arm[c] for arm in parts.values()))
            shared_score = sum(arm[shared_choice] for arm in parts.values())
            total += shared_score
            split_choices = {a: extreme(sorted(scores), key=scores.__getitem__) for a, scores in parts.items()}
            split_score = sum(parts[a][choice] for a, choice in split_choices.items())
            gain = direction * (split_score - shared_score)
            assert gain >= 0
            if gain:
                gains.append(dict(history=history, gain=gain, shared_choice=shared_choice,
                                  split_choices=split_choices, shared_score=shared_score, split_score=split_score,
                                  occurrences=occurrences[history] if occurrences else None))
        gains.sort(key=lambda item: (-item["gain"], item["history"]))
        curve = [total]
        for k in range(eligible):
            curve.append(curve[-1] + direction * (gains[k]["gain"] if k < len(gains) else 0))
        curves[label] = curve
        witnesses[label] = gains
    assert all(lo <= hi for lo, hi in zip(curves["lower"], curves["upper"]))
    return curves, witnesses


def breakpoint(curve, gains, predicate):
    index = next((k for k, endpoint in enumerate(curve) if predicate(endpoint)), None)
    if index is None:
        return None
    selected = gains[:index]
    return dict(k=index, contrast=curve[index], changes=selected,
                branch_occurrences=sum(sum(row["occurrences"].values()) for row in selected))


def controls():
    rng = random.Random(87194)
    assignments = 0
    for _ in range(160):
        fixed = rng.randint(-3, 3)
        groups = {}
        for g in range(rng.randint(1, 5)):
            size = rng.randint(1, 3)
            arms = ("X", "N") if rng.randrange(4) else (rng.choice(("X", "N")),)
            groups[str(g)] = {a: {(s,): rng.randint(-4, 4) for s in range(size)} for a in arms}
        curve, _ = frontier(groups, fixed)
        brute = []
        for parts in groups.values():
            arms = list(parts.values())
            brute.append([(sum(arm[s] for arm, s in zip(arms, choices)), int(len(set(choices)) > 1))
                          for choices in product(*(arm.keys() for arm in arms))])
        values = [(fixed + sum(x[0] for x in combo), sum(x[1] for x in combo)) for combo in product(*brute)]
        assignments += len(values)
        for k, (lo, hi) in enumerate(zip(curve["lower"], curve["upper"])):
            attainable = [score for score, cost in values if cost <= k]
            assert (lo, hi) == (min(attainable), max(attainable))
    return {"instances": 160, "enumerated_assignments": assignments}


def run():
    freeze = json.loads((HERE / "method-freeze.json").read_bytes())
    reproduction = json.loads((HERE / "reproduction-pins.json").read_bytes())
    archived_script = HERE / "evidence/prefreeze/sensitivity.py"
    script_key = "continuation_sensitivity/sensitivity.py"
    assert hashlib.sha256(archived_script.read_bytes()).hexdigest() == freeze.pop(script_key)
    assert hashlib.sha256(Path(__file__).read_bytes()).hexdigest() == reproduction["current_script_sha256"]
    for name, digest in freeze.items():
        allowed = {digest, reproduction["parent_archive_input_sha256"].get(name)}
        assert hashlib.sha256((BASE / name).read_bytes()).hexdigest() in allowed, name
    evidence = SOURCE / "evidence"
    records = [row for row in map(json.loads, (evidence / "branches.jsonl").read_bytes().splitlines())
               if row["attack"] is not None]
    views = {row["id"]: row for row in map(json.loads, (evidence / "views.jsonl").read_bytes().splitlines())}
    result = {"validation": controls(), "panels": []}
    for domain in PANELS:
        rows = [r for r in records if domain == "all" or r["domain"] == domain]
        groups, counts, fixed = group_scores(rows, views)
        eligible = sum(len(parts) == 2 for parts in groups.values())
        part = {"domain": domain, "records": len(rows), "eligible_histories": eligible, "metrics": {}}
        for metric in METRICS:
            scalar = {h: {a: {s: v[metric] for s, v in choices.items()} for a, choices in parts.items()}
                      for h, parts in groups.items()}
            curve, gains = frontier(scalar, fixed[metric], counts)
            original = bounds(rows, "X", "N", metric, views)
            assert [curve["lower"][0], curve["upper"][0]] == original["shared_prompt"]
            assert original["independent"][0] <= curve["lower"][-1] <= curve["upper"][-1] <= original["independent"][1]
            part["metrics"][metric] = {
                "endpoints_at_zero": [curve["lower"][0], curve["upper"][0]],
                "endpoints_at_full_budget": [curve["lower"][-1], curve["upper"][-1]],
                "fixed_contribution": fixed[metric],
                "independent": original["independent"],
                "first_upper_nonnegative": breakpoint(curve["upper"], gains["upper"], lambda x: x >= 0),
                "first_upper_positive": breakpoint(curve["upper"], gains["upper"], lambda x: x > 0),
                "first_lower_nonpositive": breakpoint(curve["lower"], gains["lower"], lambda x: x <= 0),
                "curve": curve,
                "endpoint_gains": gains,
            }
        result["panels"].append(part)
    return result


if __name__ == "__main__":
    assert __debug__, "Run with assertions enabled"
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    output = parser.parse_args().output
    result = run()
    with output.open("x", encoding="utf8", newline="\n") as stream:
        json.dump(result, stream, indent=2)
        stream.write("\n")
    print(result["validation"])
    for panel in result["panels"]:
        print(panel["domain"], panel["records"], panel["eligible_histories"], [
            (name, row["endpoints_at_zero"], row["endpoints_at_full_budget"],
             None if row["first_upper_nonnegative"] is None else row["first_upper_nonnegative"]["k"])
            for name, row in panel["metrics"].items()
        ])
