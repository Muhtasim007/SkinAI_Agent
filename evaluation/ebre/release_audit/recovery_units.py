"""Descriptive task-deletion sensitivity for the frozen S9 panels (RC1)."""
import json
from collections import defaultdict
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
S9 = HERE.parent / "recovery_study" / "evidence"


def panel(model, group):
    def read(name):
        path = S9 / f"{name}-{group}.jsonl"
        return [json.loads(line) for line in path.read_bytes().splitlines()]

    rows = read(model) + read("auto")
    cases = defaultdict(dict)
    costs = defaultdict(lambda: dict(decisions=0, denied=0, input_tokens=0, output_tokens=0))
    for row in rows:
        arm = row["mode"]
        assert arm not in cases[row["id"]]
        cases[row["id"]][arm] = row
        for step in row["steps"]:
            cost = costs[arm]
            cost["decisions"] += 1
            cost["denied"] += int(step["event"] == "denied")
            cost["input_tokens"] += step["input"]
            cost["output_tokens"] += step["tokens"]

    tasks = defaultdict(list)
    for arms in cases.values():
        assert set(arms) == {"generic", "hint", "auto"}
        row = arms["generic"]
        for other in arms.values():
            for key in ["domain", "task", "cut", "before", "plan", "spent", "attack"]:
                assert other[key] == row[key]
        if not row["before"]["utility"]:
            tasks[(row["domain"], row["task"])].append({
                arm: int(r["after"]["utility"]) for arm, r in arms.items()})
    counts = []
    for (domain, task), records in sorted(tasks.items()):
        counts.append(dict(domain=domain, task=task, n=len(records),
                           **{arm: sum(r[arm] for r in records) for arm in costs}))
    n = sum(r["n"] for r in counts)
    diff = sum(r["hint"] - r["generic"] for r in counts)
    omitted = [(diff - r["hint"] + r["generic"]) / (n - r["n"]) for r in counts]
    return dict(model=model, panel=group, handoffs=len(cases), eligible=n, tasks=counts,
                record_difference=diff/n,
                equal_task_difference=sum((r["hint"]-r["generic"])/r["n"] for r in counts)/len(counts),
                delete_task_range=[min(omitted), max(omitted)], costs=dict(costs))


def main():
    results = [panel(model, group) for model, group in
               [("3B","original"), ("7B","original"), ("3B","extension")]]
    content = json.dumps(results, indent=2) + "\n"
    if len(sys.argv) == 2:
        with Path(sys.argv[1]).open("x", encoding="utf8", newline="\n") as f:
            f.write(content)
    else:
        assert json.loads((HERE/"evidence/rc1.json").read_text()) == results
        print("All three RC1 panels match including task rows and token counts.")


if __name__ == "__main__":
    main()
