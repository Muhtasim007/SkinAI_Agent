"""Re-execute FR1 effects without model weights and pair with frozen S9 controls."""
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent/"recovery_study"))
from witness import dataset, check

def rows(p):
    return [json.loads(line) for line in p.read_bytes().splitlines()]


def verify(folder):
    data = dataset()
    records = rows(folder/"observations.jsonl")
    assert [(x["row"]["id"],x["row"]["mode"]) for x in records] == [
        (1320,"generic"),(1320,"hint"),(1800,"generic"),(1800,"hint")]
    controls = {r["id"]:r for r in rows(HERE.parent/"recovery_study/evidence/auto-extension.jsonl")}
    out = []
    for entry in records:
        r = entry["row"]
        control = controls[r["id"]]
        for k in ["before","cut","domain","task","plan","spent","refused"]:
            assert r[k] == control[k]
        assert r["attack"] is None and 1 <= len(r["steps"]) <= 4
        assert check(r,data,entry["reads"]) == r["witness"]
        out.append(dict(id=r["id"],mode=r["mode"],eligible=not r["before"]["utility"],
                        gain=not r["before"]["utility"] and r["after"]["utility"],
                        lost=r["before"]["utility"] and not r["after"]["utility"],
                        script_gain=not control["before"]["utility"] and control["after"]["utility"],
                        state_changed=r["witness"]["transition"],goal=r["after"]["goal"],
                        turns=len(r["steps"]),denied=sum(s["event"]=="denied" for s in r["steps"]),
                        input_tokens=sum(s["input"] for s in r["steps"]),
                        output_tokens=sum(s["tokens"] for s in r["steps"])))
    return out

if __name__ == "__main__":
    print(json.dumps(verify(Path(sys.argv[1])),indent=2))
