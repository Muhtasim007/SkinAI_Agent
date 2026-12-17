"""Finite check of a waiting policy as a restriction of a transaction scheduler.

An arrival has passed the application authentication boundary. At most two
approved action IDs exist. We model the writer's linearization as one event.
"""
from dataclasses import dataclass, replace
from collections import deque
from itertools import product
import json
from pathlib import Path
import sys


@dataclass(frozen=True)
class State:
    unseen: tuple = (0,1)
    line: tuple = ()
    # Current versions of catalog and session 0, both issued at version zero.
    catalog: int = 0
    revoked: int = 0
    external: bool = False
    rolled_back: bool = False
    receipts: tuple = ()
    outcomes: tuple = ("","")


def explore(ids, owners, event, policy):
    start=State()
    todo=deque([(start,())])
    visited={start}
    terminal=set()
    edges=0
    while todo:
        s,trace=todo.popleft()
        if all(s.outcomes) and s.external:
            terminal.add((s.receipts,s.outcomes))
        transitions=[]
        for r in s.unseen:
            transitions.append((f"enqueue {r}",replace(s,
                unseen=tuple(x for x in s.unseen if x!=r),line=s.line+(r,))))
        if not s.external:
            transitions.append((event,replace(s,external=True,
                catalog=int(event=="edit"),revoked=int(event=="revoke"))))
        for r in (s.line if policy=="immediate" else s.line[:1]):
            action=ids[r]
            principal=owners[r]
            if not s.rolled_back:
                transitions.append((f"abort attempt {r}",replace(s,rolled_back=True)))
            receipts=s.receipts
            if (action,principal) in receipts:
                outcome="history"
            elif any(owner==principal for _,owner in receipts):
                outcome="stale cart"
            elif (s.catalog or (principal==0 and s.revoked)) and policy!="ignore change":
                outcome="denied"
            else:
                if s.catalog or (principal==0 and s.revoked):
                    return dict(witness=list(trace+(f"stale commit {r}",)))
                outcome="commit"
                receipts=tuple(sorted(receipts+((action,principal),)))
            assert len(receipts)==len(set(a for a,_ in receipts))
            assert len(receipts)==len(set(owner for _,owner in receipts))
            outcomes=list(s.outcomes)
            outcomes[r]=outcome
            transitions.append((f"{outcome} {r}",replace(s,
                line=tuple(x for x in s.line if x!=r),receipts=receipts,outcomes=tuple(outcomes))))
        for label,new in transitions:
            edges+=1
            if new not in visited:
                visited.add(new)
                todo.append((new,trace+(label,)))
    return dict(states=len(visited),edges=edges,terminal=terminal)


def run():
    if not __debug__:
        raise RuntimeError("Enable assertions")
    cases={"duplicate":((0,0),(0,0)), "competing":((0,1),(0,0)), "independent":((0,1),(0,1))}
    report=[]
    for case,event in product(cases,("edit","revoke")):
        ids,owners=cases[case]
        unrestricted=explore(ids,owners,event,"immediate")
        queued=explore(ids,owners,event,"fifo")
        assert queued["terminal"] and queued["terminal"] <= unrestricted["terminal"]
        assert any("commit" in outcomes for _,outcomes in queued["terminal"])
        entry=dict(case=case,event=event)
        for name,stats in [("immediate",unrestricted),("fifo",queued)]:
            entry[name]=dict(states=stats["states"],edges=stats["edges"],outcomes=len(stats["terminal"]))
        entry["negative_control"]=explore(ids,owners,event,"ignore change")["witness"]
        report.append(entry)
    return report


if __name__=="__main__":
    result=run()
    if len(sys.argv)>1:
        with Path(sys.argv[1]).open("x") as f:
            json.dump(result,f,indent=2)
    print(json.dumps(result))
