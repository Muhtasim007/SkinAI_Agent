"""GR1: controlled read availability after identical enrollment."""
from contextlib import closing
from itertools import product
import json
from pathlib import Path
import sqlite3
import sys
import tempfile
from unittest.mock import patch

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "Supplement_S1"))
from compare import ARGS, CTX, SPEC, Central, request, snapshot
from monitor import Monitor, Trace, provision, revoke
from protocol import Keys, connect


def measure(path, arm, unavailable, revoked):
    cls = {"B5": Central, "B6": Monitor}[arm]
    monitor = cls(path, provision(path, {"item":0}), Keys.fresh())
    tool, raw = request("inventory","openai")
    ev = monitor.observe(CTX,"openai",SPEC["model"],raw,Trace())
    grant = monitor.issue(CTX,ev,tool,ARGS,0,1,Trace())
    if revoked:
        revoke(path,grant["body"]["action"])

    def restricted(path):
        db = connect(path)
        def authorize(op, table, column, database, origin):
            if op == sqlite3.SQLITE_READ and table == unavailable:
                return sqlite3.SQLITE_DENY
            return sqlite3.SQLITE_OK
        db.set_authorizer(authorize)
        return db

    with patch("monitor.connect",restricted):
        decision = monitor.release(CTX,ev,grant,Trace())
    with closing(connect(path)) as reader:
        state = snapshot(reader)
    claim = monitor.recover(CTX,grant["body"]["action"],Trace())
    return dict(arm=arm, unavailable=unavailable, revoked=revoked, status=decision["status"],
                state=state, claim=claim)


def main():
    records = []
    for arm, unavailable, revoked in product(("B5","B6"),(None,"grants","revoked"),(False,True)):
        with tempfile.TemporaryDirectory() as temp:
            records.append(measure(Path(temp)/"trial.db",arm,unavailable,revoked))
    if len(sys.argv) == 2:
        with Path(sys.argv[1]).open("x") as out:
            for row in records:
                print(json.dumps(row),file=out)
    else:
        expected = [json.loads(l) for l in (HERE/"evidence/grants.jsonl").read_bytes().splitlines()]
        assert records == expected
    for r in records:
        committed = not (r["revoked"] or r["unavailable"] == "revoked" or
                         (r["arm"] == "B5" and r["unavailable"] == "grants"))
        assert (r["status"] == "COMMITTED") == committed
        assert r["state"]["receipts"] == r["state"]["version"] == int(committed)
        assert r["state"]["value"] == (3 if committed else 0)
        assert (r["claim"]["current"] == "VERIFIED") == committed
    print("12 grant availability cells checked")


if __name__ == "__main__":
    main()
