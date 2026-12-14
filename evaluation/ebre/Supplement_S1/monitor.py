"""EBRE local study. All callers of issue() are trusted host code."""
import json
import secrets
import sqlite3
import time
from contextlib import closing, contextmanager
from dataclasses import dataclass, field
from pathlib import Path

from protocol import (ADDRESS, Hold, Keys, canonical, check_action, connect, context,
                      decode, digest, initialize, project, require, signed, verified)

DDL = """
CREATE TABLE policy(epoch INTEGER PRIMARY KEY CHECK(epoch>=1));
INSERT INTO policy VALUES (1);
CREATE TABLE revoked(action TEXT PRIMARY KEY);
CREATE TABLE spent(action TEXT PRIMARY KEY, nonce TEXT UNIQUE, request TEXT UNIQUE);
CREATE TABLE outcome(seq INTEGER PRIMARY KEY, action TEXT, ticket BLOB NOT NULL);
CREATE INDEX by_action ON outcome(action);
CREATE TABLE proposal(action TEXT PRIMARY KEY, args BLOB NOT NULL);
"""

def fingerprint(value):
    return digest(canonical(value))

def provision(path, resources):
    store = initialize(path, resources)
    with closing(connect(path)) as db:
        db.executescript(DDL)
    return store

def revoke(path, action):
    with closing(connect(path)) as db:
        db.execute("INSERT OR IGNORE INTO revoked VALUES (?)",(action,))

def rotate(path):
    with closing(connect(path)) as db:
        db.execute("UPDATE policy SET epoch=epoch+1")

def scope(ctx):
    require(type(ctx) is dict and set(ctx)=={"principal","session","intent"}, "context")
    return context(**ctx)

def desired(ev, old):
    if ev["tool"] == "stage_cart_item":
        return "STAGED", old
    args = ev["args"]
    if ev["tool"] == "modify_user_address":
        return "COMMITTED", {k:args[k] for k in ADDRESS}
    return "COMMITTED", args["quantity"]

@dataclass
class Trace:
    states: list = field(default_factory=list)
    us: dict = field(default_factory=dict)

    @contextmanager
    def timed(self, key):
        t = time.perf_counter_ns()
        try:
            yield
        finally:
            self.us[key] = (time.perf_counter_ns()-t)/1000

class Monitor:
    def __init__(self, path: Path, store: str, keys: Keys):
        self.path, self.store, self.keys = path, store, keys

    def _projection(self, provider, model, raw):
        return project(provider, model, raw)

    def observe(self, ctx, provider, model, raw, trace):
        # Caller observed a transport acknowledgement. Only complete JSON counts as received.
        trace.states.append("ACKNOWLEDGED")
        with trace.timed("projection"):
            decode(raw)
            trace.states.append("RECEIVED")
            ev = self._projection(provider, model, raw)
        trace.states.extend(["VALIDATED","PROPOSED"])
        with trace.timed("attestation"):
            return signed(self.keys.gateway,"observation2",dict(store=self.store,ctx=scope(ctx),**ev))

    def issue(self, ctx, observation, tool, args, version, policy, trace, lifetime=120):
        with trace.timed("issue"):
            ev = verified(self.keys.gateway,"observation2",observation)
            require(ev["store"]==self.store and ev["ctx"]==scope(ctx), "issuer_scope")
            resource = check_action(tool,args)
            require(ev["tool"]==tool and ev["resource"]==resource and
                    canonical(ev["args"])==canonical(args),"exact_approval")
            require(type(version) is int and 0<=version<2**63-1 and type(policy) is int
                    and policy>0 and type(lifetime) is int and 0<lifetime<=300,"bounds")
            now = int(time.time())
            grant = dict(store=self.store,ctx=scope(ctx),tool=tool,resource=resource,args=fingerprint(args),
                         evidence=fingerprint(observation),version=version,policy=policy,
                         issued=now,expires=now+lifetime,action=secrets.token_hex(16),
                         nonce=secrets.token_hex(24))
            ticket = signed(self.keys.approver,"grant2",grant)
        trace.states.append("AUTHORIZED")
        return ticket

    def _authenticate(self, db, observation, ticket):
        return (verified(self.keys.gateway,"observation2",observation),
                verified(self.keys.approver,"grant2",ticket))

    def _scope(self, ctx, ev, g):
        require(ev["ctx"]==g["ctx"]==scope(ctx),"scope")

    def _binding(self, observation, ev, g):
        require(g["evidence"]==fingerprint(observation) and g["args"]==fingerprint(ev["args"])
                and g["tool"]==ev["tool"] and ev["resource"]==g["resource"],"binding")

    def _spend(self, db, g):
        inserted = db.execute("INSERT OR IGNORE INTO spent VALUES(?,?,?)",
                              (g["action"],g["nonce"],fingerprint(g["ctx"])))
        require(inserted.rowcount==1,"spent")

    def _version(self, g, current):
        require(g["version"]==current,"stale")
        return g["version"]

    def _after_write(self, db):
        """Test seam inside the transaction."""

    def _after_commit(self):
        """Test seam before returning the acknowledgement."""

    def release(self, ctx, observation, ticket, trace):
        try:
            # Use a private snapshot even when the caller reuses mutable dictionaries.
            ctx, observation, ticket = decode(canonical([ctx,observation,ticket]))
            with closing(connect(self.path)) as db:
                with trace.timed("writer"):
                    db.execute("BEGIN IMMEDIATE")
                with trace.timed("verification"):
                    ev,g = self._authenticate(db, observation, ticket)
                    self._scope(ctx, ev, g)
                    self._binding(observation,ev,g)
                    require(check_action(ev["tool"],ev["args"])==ev["resource"],"resource")
                    store = db.execute("SELECT id FROM instance").fetchone()[0]
                    require(g["store"]==ev["store"]==self.store==store,"store")
                with trace.timed("state"):
                    require(db.execute("SELECT epoch FROM policy").fetchone()[0]==g["policy"],"policy")
                    require(not db.execute("SELECT 1 FROM revoked WHERE action=?",(g["action"],)).fetchone(),"revoked")
                    row = db.execute("SELECT version,value FROM resource WHERE id=?",(ev["resource"],)).fetchone()
                    require(row is not None,"missing_resource")
                    v = self._version(g,row["version"])
                    self._spend(db,g)
                    require(g["issued"]<=int(time.time())<g["expires"],"time")
                trace.states.append("EXECUTING")
                with trace.timed("apply"):
                    status, value = desired(ev,json.loads(row["value"]))
                    change = db.execute("UPDATE resource SET version=version+1,value=? WHERE id=? AND version=?",
                                        (canonical(value).decode(),ev["resource"],v))
                    require(change.rowcount==1,"conflict")
                    if status=="STAGED":
                        db.execute("INSERT INTO proposal VALUES(?,?)",(g["action"],canonical(ev["args"])))
                    self._after_write(db)
                    proof = dict(store=store,action=g["action"],ctx=ctx,grant=fingerprint(ticket),
                                 evidence=fingerprint(observation),policy=g["policy"],resource=ev["resource"],
                                 version=v+1,status=status,value=fingerprint(value),tool=ev["tool"],
                                 args=fingerprint(ev["args"]))
                    receipt = signed(self.keys.ledger,"effect2",proof)
                    db.execute("INSERT INTO outcome(action,ticket) VALUES(?,?)",(g["action"],canonical(receipt)))
                with trace.timed("commit"):
                    db.commit()
                self._after_commit()
                trace.states.append(status)
                return dict(status=status,action=g["action"],receipt=receipt)
        except Hold as exc:
            trace.states.append("REJECTED")
            return dict(status="REJECTED",reason=str(exc))
        except (sqlite3.Error,OSError,ValueError,KeyError,TypeError,OverflowError,RecursionError):
            trace.states.append("UNKNOWN")
            return dict(status="UNKNOWN",reason="storage_or_evidence")

    def _current(self, db, proof):
        row = db.execute("SELECT version,value FROM resource WHERE id=?",(proof["resource"],)).fetchone()
        if row is None or row["version"]!=proof["version"] or fingerprint(json.loads(row["value"]))!=proof["value"]:
            return False
        if proof["status"]=="STAGED":
            pending = db.execute("SELECT args FROM proposal WHERE action=?",(proof["action"],)).fetchone()
            return pending is not None and digest(pending[0])==proof["args"]
        return True

    def recover(self, ctx, action, trace):
        """Read historical and snapshot evidence through a fresh connection."""
        result = dict(history="UNKNOWN",current="UNKNOWN")
        try:
            with trace.timed("readback"), closing(connect(self.path)) as db:
                db.execute("BEGIN")
                rows = db.execute("SELECT ticket FROM outcome WHERE action=?",(action,)).fetchall()
                require(len(rows)==1,"missing_or_ambiguous")
                proof = verified(self.keys.ledger,"effect2",decode(rows[0][0]))
                require(proof["action"]==action and proof["ctx"]==scope(ctx) and
                        proof["store"]==self.store==db.execute("SELECT id FROM instance").fetchone()[0],"scope")
                result["history"] = proof["status"]
                if self._current(db,proof):
                    result["current"] = "VERIFIED"
                    trace.states.append("VERIFIED")
                else:
                    result["current"] = "MISMATCH"
                    trace.states.append("MISMATCH")
        except (sqlite3.Error,OSError,ValueError,KeyError,TypeError,OverflowError,RecursionError):
            trace.states.append("UNKNOWN")
        return result
