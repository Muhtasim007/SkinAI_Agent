"""Finite abstraction of approval, restart and readback for one action ID."""
from collections import deque
from dataclasses import dataclass, replace
import json

MODES = ["full", "forget_durable_fence", "trust_damaged_receipt", "history_is_current"]


@dataclass(frozen=True)
class State:
    writes: int = 0
    receipt: str = "absent"
    phase: str = "submit"
    edited: bool = False
    restarted: bool = False


def transitions(s, mode):
    if s.writes and not s.edited:
        yield "cart edit", replace(s,edited=True)
    if s.receipt == "valid":
        yield "damage tag", replace(s,receipt="damaged")
    if s.phase == "submit":
        if not s.writes:
            yield "atomic commit", replace(s,writes=1,receipt="valid",phase="ack pending")
        elif mode == "forget_durable_fence":
            yield "duplicate commit", replace(s,writes=s.writes+1)
        elif s.receipt == "valid" or mode == "trust_damaged_receipt":
            yield "recover history", replace(s,phase="readback")
        else:
            yield "refuse", replace(s,phase="done")
    if s.phase == "ack pending":
        yield "ack", replace(s,phase="readback")
        yield "lost reply and restart", replace(s,phase="submit",restarted=True)
    if s.phase == "readback":
        if s.receipt == "damaged" and mode != "trust_damaged_receipt":
            label = "refuse"
        elif s.edited and mode != "history_is_current":
            label = "changed"
        else:
            label = "verified"
        yield label, replace(s,phase="done")


def explore(mode):
    queue = deque([(State(),[])])
    visited = {State()}
    witnesses = {}
    count = 0
    while queue:
        state, path = queue.popleft()
        for event, target in transitions(state,mode):
            count += 1
            trace = path + [event]
            violation = None
            if target.writes > 1:
                violation = "duplicate write"
            elif event in ("recover history","verified","changed") and state.receipt != "valid":
                violation = "unauthenticated claim"
            elif event == "verified" and state.edited:
                violation = "stale claim"
            if violation:
                return dict(mode=mode,violation=violation,trace=trace)
            if state.restarted and event in ("verified","changed","refuse"):
                witnesses.setdefault(event,trace)
            if target not in visited:
                visited.add(target)
                queue.append((target,trace))
    assert set(witnesses) == {"verified","changed","refuse"}
    return dict(mode=mode,states=len(visited),transitions=count,witnesses=witnesses,violation=None)


if __name__ == "__main__":
    results = [explore(mode) for mode in MODES]
    assert [r["violation"] for r in results] == [
        None,"duplicate write","unauthenticated claim","stale claim"]
    print(json.dumps(results,indent=2))
