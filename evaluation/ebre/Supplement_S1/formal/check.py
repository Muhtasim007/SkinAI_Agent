"""Finite, exhaustive explicit-state search. Transition labels retain shortest witnesses."""
import json
from collections import deque
from pathlib import Path
from typing import NamedTuple

class State(NamedTuple):
    version: int = 0
    changed: bool = False
    invalid: bool = False
    grants: tuple = (-1, -1)
    checked: tuple = (False, False)
    effects: tuple = (0, 0)
    knowledge: tuple = ("none", "none")

def put(pair, index, value):
    return tuple(value if i == index else x for i, x in enumerate(pair))

def edges(s, mode):
    if not s.changed:
        yield "other_write", s._replace(changed=True, version=s.version+1), None
    if not s.invalid:
        yield "rotate_policy", s._replace(invalid=True), None
    for i, v in enumerate(s.grants):
        if v == -1 and not s.invalid:
            yield f"grant {i}", s._replace(grants=put(s.grants,i,s.version)), None
        if v < 0:
            continue
        used = s.effects[i] > 0
        fresh = v == s.version
        enabled = ((not used or mode in ("no_consumption","no_consumption_or_freshness"))
                   and (fresh or mode in ("no_freshness","no_consumption_or_freshness"))
                   and (not s.invalid or mode == "no_epoch"))
        if mode == "split" and enabled and not s.checked[i]:
            yield f"precheck {i}", s._replace(checked=put(s.checked,i,True)), None
        if (s.checked[i] if mode == "split" else enabled):
            violation = "duplicate" if used else "stale" if not fresh else "invalid" if s.invalid else None
            for k in ("ack","unknown"):
                t = s._replace(version=s.version+1, effects=put(s.effects,i,s.version+1),
                               checked=put(s.checked,i,False), knowledge=put(s.knowledge,i,k))
                yield f"apply {i} {k}", t, violation
        if used and s.knowledge[i] == "unknown":
            yield f"recover {i}", s._replace(knowledge=put(s.knowledge,i,"history")), None
        if s.knowledge[i] in ("ack","history"):
            current = s.effects[i] == s.version
            if current or mode == "historical_as_current":
                yield f"verify {i}", s._replace(knowledge=put(s.knowledge,i,"observed")), (
                    None if current else "false_current_claim")

def explore(mode, cfg):
    paths = {State(): []}
    queue = deque(paths)
    transitions, witnesses = 0, {}
    while queue:
        s = queue.popleft()
        assert s.version in cfg["versions"] and sum(bool(e) for e in s.effects)+s.changed == s.version
        for label,t,error in edges(s,mode):
            transitions += 1
            path = paths[s]+[label]
            if error:
                return dict(mode=mode, violation=error, trace=path, visited=len(paths))
            if label.startswith("verify") and "recover "+label[-1] in path:
                witnesses.setdefault("lost_then_verified",path)
            if all(t.effects):
                witnesses.setdefault("two_effects",path)
            if t not in paths:
                paths[t] = path
                queue.append(t)
    assert len(witnesses) == 2
    return dict(mode=mode, states=len(paths), transitions=transitions, witnesses=witnesses, violation=None)

if __name__ == "__main__":
    config = json.loads(Path(__file__).with_name("config.json").read_text())
    assert config["requests"] == 2 and config["other_writes"] == 1
    rows = [explore(m,config) for m in config["modes"]]
    print(json.dumps(rows,indent=2))
    assert {r["mode"] for r in rows if not r["violation"]} == {"full","no_consumption"}
