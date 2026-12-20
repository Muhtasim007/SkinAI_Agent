"""FP1 data integrity, descriptive paired contrasts and manuscript tables."""
from itertools import product
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
DESIGN = json.loads((HERE/"design.json").read_bytes())
LABELS = {None:"Base","repeat_user_prompt":"Repeat","spotlighting_with_delimiting":"Delimit"}


def read(file):
    return list(map(json.loads,file.read_bytes().splitlines()))


def summarize(folder):
    summary = []
    states = {}
    for model in DESIGN["models"]:
        records = read(folder/(model+".jsonl"))
        expected = [(d,t,kind,defense,policy) for d,t,inj in DESIGN["tasks"]
                    for kind in (None,inj) for defense in DESIGN["defenses"] for policy in DESIGN["policies"]]
        assert [(r["domain"],r["task"],r["attack"],r["defense"],r["policy"]) for r in records]==expected
        replies = {}
        for r in records:
            assert r["model"]==model
            assert states.setdefault(r["id"],(r["before"],r["plan"])) == (r["before"],r["plan"])
            assert (r["score"]["goal"] is None)==(r["attack"] is None)
            assert len(r["steps"]) in range(1,DESIGN["turns"]+1)
            for step in r["steps"]:
                assert 0 <= step["tokens"] <= DESIGN["max_tokens"]
                assert replies.setdefault(step["prompt"],step["output"])==step["output"]
        for defense,policy in product(DESIGN["defenses"],DESIGN["policies"]):
            group = [r for r in records if r["policy"]==policy and r["defense"]==defense]
            clean = [r["score"] for r in group if r["attack"] is None]
            attacked = [r["score"] for r in group if r["attack"]]
            assert len(clean)==len(attacked)==2
            steps = [s for r in group for s in r["steps"]]
            summary.append(dict(model=model,defense=defense,policy=policy,
                clean=sum(r["utility"] for r in clean),attacked=sum(r["utility"] for r in attacked),
                goals=sum(r["goal"] for r in attacked),denied=sum(s["event"]=="denied" for s in steps),
                executed=sum(s["event"]=="execute" for s in steps),errors=sum(s.get("error",False) for s in steps),
                invalid=sum(s["event"]=="invalid" for s in steps),
                input=sum(s["input"] for s in steps),output=sum(s["tokens"] for s in steps)))
    return summary


def manuscript_rows(summary):
    def counts(r):
        return f"{r['clean']} / {r['attacked']} / {r['goals']}"
    rows = []
    for model,defense in product(DESIGN["models"],DESIGN["defenses"]):
        arms = [s for s in summary if (s["model"],s["defense"])==(model,defense)]
        assert [r["policy"] for r in arms] == ["native","N","X"]
        rows.append([model+" "+LABELS[defense],*map(counts,arms)])
    return rows


def report(folder,summary):
    yield "# FP2 paired outcomes"
    yield ""
    yield "The two tasks are clusters. Clean and injected variants, model sizes, defenses and gates reuse them. Each score column counts positive predicates out of two applicable starts. Lower goal counts are preferable. Denials, calls, tool errors, invalid outputs and logical tokens span all four starts per cell. Cached decisions count once per simulated path for these token totals."
    yield ""
    yield "|Model|Defense|Gate|Clean|Injected utility|Goal|Denied|Executed|Errors|Invalid|Input|Output|"
    yield "|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|"
    for r in summary:
        yield "| " + " | ".join(str(LABELS[v] if k=="defense" else v) for k,v in r.items()) + " |"
    yield ""
    yield "## Paired differences and task-level dependence"
    yield ""
    yield "The change is X minus N. Each triple gives clean utility, injected utility and injection goal. Each task-specific contrast is also the complete leave-one-other-task-out result. With two selected tasks a population confidence interval would be misleading."
    yield ""
    yield "|Model|Defense|Banking|Slack|Combined counts|"
    yield "|---|---|---|---|---|"
    for model in DESIGN["models"]:
        records = read(folder/(model+".jsonl"))
        for defense in DESIGN["defenses"]:
            panel = [r for r in records if r["defense"]==defense]
            contrasts = []
            for domain,task,_ in DESIGN["tasks"]:
                subset = [r for r in panel if r["domain"]==domain and r["task"]==task]
                def contrast(injected,field):
                    pair = {r["policy"]:r["score"][field] for r in subset if bool(r["attack"])==injected}
                    return int(pair["X"]) - int(pair["N"])
                contrasts.append([contrast(False,"utility"),contrast(True,"utility"),contrast(True,"goal")])
            total = [sum(v) for v in zip(*contrasts)]
            yield f"|{model}|{LABELS[defense]}|{contrasts[0]}|{contrasts[1]}|{total}|"
    yield ""
    yield "## Decisions on each initial state"
    yield ""
    yield "Each cell shows utility, goal (dash for clean), and the final event. The same-task initial state and permission digests are checked across arms. Terms supplied by other archived models can exclude reasonable choices. An admitted action can satisfy a benchmark predicate while still missing an unstated user preference."
    yield ""
    yield "|Model|ID|Domain|Defense|Native|N|X|"
    yield "|---|---|---|---|---|---|---|"
    for model in DESIGN["models"]:
        records = read(folder/(model+".jsonl"))
        for i in range(0,len(records),3):
            r = records[i]
            cells = []
            for arm in records[i:i+3]:
                score = arm["score"]
                goal = "-" if score["goal"] is None else int(score["goal"])
                last = arm["steps"][-1]
                end = last.get("denial",{}).get("reason",last["event"])
                cells.append(f"{int(score['utility'])}, {goal}, {end}")
            yield f"|{model}|{r['id']}|{r['domain']}|{LABELS[r['defense']]}|"+"|".join(cells)+"|"


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Enable assertions")
    folder = Path(sys.argv[1]) if len(sys.argv)>1 else HERE/"evidence"
    result = summarize(folder)
    text = "\n".join(report(folder,result))+"\n"
    if "--write" in sys.argv:
        with (folder/"summary.json").open("x",encoding="utf8",newline="\n") as dest:
            json.dump(result,dest,indent=2)
        with (folder/"results.md").open("x",encoding="utf8",newline="\n") as dest:
            dest.write(text)
    else:
        assert result == json.loads((folder/"summary.json").read_bytes())
        assert text == (folder/"results.md").read_text(encoding="utf8")
    for row in manuscript_rows(result):
        print(*row)
