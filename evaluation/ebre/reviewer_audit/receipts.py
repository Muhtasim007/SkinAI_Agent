"""Local SQLite recovery experiment. Only the read-only recovery step is varied."""
from contextlib import closing, ExitStack
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
import json
import sys

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "Supplement_S1"))
from bench.inputs import wire
from monitor import Monitor, Trace, provision
from protocol import Keys, canonical, connect, context

CTX = context("fixture", "session", "request")
ARGS = dict(resource="item", quantity=3)
CASES = ("intact", "damaged_tag", "missing", "duplicate", "different_session",
         "later_write", "restored_value", "damaged_tag_and_later_write")


def experiment(path, case):
    monitor = Monitor(path, provision(path, {"item": 0}), Keys.fresh())
    obs = monitor.observe(CTX, "openai", "test-model", wire("openai", "set_inventory", ARGS), Trace())
    grant = monitor.issue(CTX, obs, "set_inventory", ARGS, 0, 1, Trace())
    result = monitor.release(CTX, obs, grant, Trace())
    assert result["status"] == "COMMITTED"
    caller = CTX if case != "different_session" else dict(CTX, session="second")
    with closing(connect(path)) as db:
        if case.startswith("damaged_tag"):
            receipt = result["receipt"]
            receipt["mac"] = ("1" if receipt["mac"][0] == "0" else "0") + receipt["mac"][1:]
            db.execute("UPDATE outcome SET ticket=?", (canonical(receipt),))
        if case == "missing":
            db.execute("DELETE FROM outcome")
        if case == "duplicate":
            db.execute("INSERT INTO outcome(action,ticket) SELECT action,ticket FROM outcome")
        if case.endswith("later_write") or case == "restored_value":
            db.execute("UPDATE resource SET version=version+1, value='8'")
        if case == "restored_value":
            db.execute("UPDATE resource SET version=version+1, value='3'")
        initial = tuple(db.execute("SELECT version,value FROM resource").fetchone())
        for check_mac in (True, False):
            for check_state in (True, False):
                with ExitStack() as stack:
                    if not check_mac:
                        stack.enter_context(patch("monitor.verified", side_effect=read_fixture))
                    if not check_state:
                        stack.enter_context(patch.object(monitor, "_current", return_value=True))
                    evidence = monitor.recover(caller, result["action"], Trace())
                trusted = case in {"intact", "later_write", "restored_value"}
                current = case == "intact"
                if check_mac and check_state:
                    assert evidence["history"] == ("COMMITTED" if trusted else "UNKNOWN")
                    assert evidence["current"] == ("VERIFIED" if current else "MISMATCH" if trusted else "UNKNOWN")
                assert tuple(db.execute("SELECT version,value FROM resource").fetchone()) == initial
                yield dict(case=case, mac=check_mac, state=check_state, **evidence,
                           unsupported_history=not trusted and evidence["history"] != "UNKNOWN",
                           unsupported_current=not current and evidence["current"] == "VERIFIED")


def read_fixture(key, domain, ticket):
    assert domain == "effect2"
    return ticket["body"]


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Enable assertions")
    rows = []
    for case in CASES:
        with TemporaryDirectory() as folder:
            rows.extend(experiment(Path(folder) / "trial.db", case))
    with Path(sys.argv[1]).open("x") as f:
        for row in rows:
            print(json.dumps(row), file=f)
    for mac, state in [(True, True), (False, True), (True, False), (False, False)]:
        cell = [r for r in rows if (r["mac"], r["state"]) == (mac, state)]
        print(mac, state, len(cell), sum(r["unsupported_history"] for r in cell),
              sum(r["unsupported_current"] for r in cell))
