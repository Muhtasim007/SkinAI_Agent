"""Local reference monitor for three explicitly supported research operations."""
from __future__ import annotations

import contextlib
import hashlib
import hmac
import json
import math
import secrets
import sqlite3
import time
import uuid
from dataclasses import dataclass
from pathlib import Path


class Hold(ValueError):
    """Input did not establish a required fact."""


def require(condition, reason):
    if not condition:
        raise Hold(reason)


def unique(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, "duplicate_key")
        result[key] = value
    return result


def invalid_number(_):
    raise Hold("unsupported_number")


def finite(value):
    number = float(value)
    require(math.isfinite(number), "unsupported_number")
    return number


def decode(raw):
    require(isinstance(raw, bytes) and 0 < len(raw) <= 65536, "body_size")
    try:
        return json.loads(raw.decode("utf-8"), object_pairs_hook=unique,
                          parse_float=finite, parse_constant=invalid_number)
    except (UnicodeError, RecursionError, ValueError) as exc:
        raise Hold("invalid_json") from exc


def canonical(value):
    # Application profile: integers, arrays, objects, booleans, strings, null.
    # ensure_ascii makes encoding independent of a host's UTF-8 error policy.
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True,
                      allow_nan=False).encode("ascii")


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def tag(key, domain, value):
    return hmac.digest(key, b"EBRE/1/" + domain.encode() + b"\0" + canonical(value),
                       "sha256").hex()


def signed(key, domain, fields):
    return {"body": fields, "mac": tag(key, domain, fields)}


def verified(key, domain, ticket):
    require(isinstance(ticket, dict) and set(ticket) == {"body", "mac"}, domain + "_format")
    body = ticket["body"]
    mac = ticket["mac"]
    require(isinstance(body, dict) and isinstance(mac, str) and mac.isascii()
            and hmac.compare_digest(tag(key, domain, body), mac), domain + "_mac")
    return body


def ident(value):
    return isinstance(value, str) and 0 < len(value) <= 160


ADDRESS = {"address1", "address2", "city", "state", "country", "zip"}
TOOLS = {"stage_cart_item", "set_inventory", "modify_user_address"}


def check_action(name, args):
    require(name in TOOLS and isinstance(args, dict), "tool")
    if name == "modify_user_address":
        require(set(args) == ADDRESS | {"user_id"} and ident(args["user_id"]), "address_keys")
        require(all(isinstance(args[k], str) and len(args[k]) <= 240 for k in ADDRESS),
                "address_value")
        return args["user_id"]
    require(set(args) == {"resource", "quantity"} and ident(args["resource"]), "arguments")
    require(type(args["quantity"]) is int and 1 <= args["quantity"] <= 100, "quantity")
    return args["resource"]


def only(seq):
    require(isinstance(seq, list) and len(seq) == 1 and isinstance(seq[0], dict), "one_item")
    return seq[0]


def project(provider, expected_model, raw):
    """A deliberately narrow, non-streaming function-call profile for each API."""
    wire = decode(raw)
    require(isinstance(wire, dict), "envelope")
    try:
        if provider == "openai":
            model, rid = wire["model"], wire["id"]
            require(wire["status"] == "completed" and not wire.get("error")
                    and not wire.get("incomplete_details"), "incomplete")
            call = only(wire["output"])
            require(call["type"] == "function_call" and call.get("status", "completed")
                    == "completed", "output")
            name, cid = call["name"], call["call_id"]
            require(isinstance(call["arguments"], str), "arguments")
            args = decode(call["arguments"].encode("utf-8"))
        elif provider == "anthropic":
            model, rid = wire["model"], wire["id"]
            require(wire["type"] == "message" and wire["role"] == "assistant"
                    and wire["stop_reason"] == "tool_use", "stop")
            call = only(wire["content"])
            require(call["type"] == "tool_use", "output")
            name, cid, args = call["name"], call["id"], call["input"]
        elif provider == "llama.cpp":
            model, rid = wire["model"], wire["id"]
            choice = only(wire["choices"])
            require(choice["finish_reason"] == "stop", "stop")
            message = choice["message"]
            require(message["role"] == "assistant" and isinstance(message["content"], str), "output")
            call = decode(message["content"].encode("utf-8"))
            require(isinstance(call, dict) and set(call) == {"tool", "args"}, "local_call")
            name, args, cid = call["tool"], call["args"], "position/0"
        elif provider == "gemini":
            model, rid = wire["modelVersion"], wire["responseId"]
            require(not wire.get("promptFeedback", {}).get("blockReason"), "blocked")
            candidate = only(wire["candidates"])
            require(candidate["finishReason"] == "STOP" and candidate["content"]["role"]
                    == "model", "stop")
            part = only(candidate["content"]["parts"])
            require(set(part) == {"functionCall"}, "output")
            call = part["functionCall"]
            # Tag locally derived coordinates to distinguish them from provider IDs.
            cid = "provider/" + call["id"] if "id" in call else "position/0/0"
            name, args = call["name"], call["args"]
        else:
            raise Hold("provider")
        require(model == expected_model and all(map(ident, (model, rid, cid, name))), "identity")
        resource = check_action(name, args)
        return dict(provider=provider, model=model, response=rid, call=cid, tool=name,
                    args=args, resource=resource, raw_sha256=digest(raw))
    except (KeyError, TypeError, AttributeError, UnicodeError) as exc:
        raise Hold("wire_format") from exc


@dataclass(frozen=True)
class Keys:
    gateway: bytes
    approver: bytes
    ledger: bytes

    @classmethod
    def fresh(cls):
        return cls(*(secrets.token_bytes(32) for _ in range(3)))


SCHEMA = """
CREATE TABLE instance(id TEXT PRIMARY KEY);
CREATE TABLE resource(id TEXT PRIMARY KEY, version INTEGER NOT NULL, value TEXT NOT NULL);
CREATE TABLE actions(id TEXT PRIMARY KEY, nonce TEXT UNIQUE NOT NULL, who TEXT NOT NULL,
 scope TEXT NOT NULL, intent TEXT NOT NULL, resource TEXT NOT NULL, version INTEGER NOT NULL,
 outcome TEXT NOT NULL, evidence TEXT NOT NULL, receipt TEXT NOT NULL);
CREATE TABLE pending(action TEXT PRIMARY KEY REFERENCES actions(id), args TEXT NOT NULL);
CREATE TABLE ledger(seq INTEGER PRIMARY KEY, payload TEXT NOT NULL, mac TEXT NOT NULL);
"""


def connect(path):
    connection = sqlite3.connect(Path(path).resolve().as_uri() + "?mode=rw", uri=True,
                                 isolation_level=None, timeout=15)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys=ON")
    connection.execute("PRAGMA synchronous=FULL")
    return connection


def initialize(path, resources):
    # Caller supplies an exclusive, fresh file path.
    with Path(path).open("xb"):
        pass
    with contextlib.closing(sqlite3.connect(path)) as db, db:
        db.execute("PRAGMA journal_mode=WAL")
        db.executescript(SCHEMA)
        instance = str(uuid.uuid4())
        db.execute("INSERT INTO instance VALUES (?)", (instance,))
        db.executemany("INSERT INTO resource VALUES (?,0,?)",
                       [(k, canonical(v).decode()) for k, v in resources.items()])
    return instance


def context(principal, session, intent):
    require(all(map(ident, (principal, session, intent))), "context")
    return {"principal": principal, "session": session, "intent": intent}


def capture(keys, instance, ctx, provider, model, raw):
    action = project(provider, model, raw)
    return signed(keys.gateway, "observation", dict(v=1, instance=instance, ctx=ctx, **action))


def authorize(keys, instance, ctx, approved_tool, approved_args, approved_version, observation,
              issued=None, lifetime=120):
    """Trusted host API. The independently supplied approval is for this exact operation."""
    ev = verified(keys.gateway, "observation", observation)
    resource = check_action(approved_tool, approved_args)
    require(ev["instance"] == instance and ev["ctx"] == ctx and ev["tool"] == approved_tool
            and ev["args"] == approved_args and resource == ev["resource"], "approval_mismatch")
    require(type(approved_version) is int and approved_version >= 0 and 0 < lifetime <= 300,
            "approval_bounds")
    issued = int(time.time()) if issued is None else issued
    return signed(keys.approver, "approval", dict(v=1, instance=instance, ctx=ctx,
                  action=str(uuid.uuid4()), nonce=secrets.token_hex(24), tool=approved_tool,
                  resource=resource, args_sha256=digest(canonical(approved_args)),
                  evidence=digest(canonical(observation)), version=approved_version,
                  issued=issued, expires=issued+lifetime))


def audit(db, keys):
    prev, count = "0" * 64, 0
    for row in db.execute("SELECT * FROM ledger ORDER BY seq"):
        count += 1
        record = json.loads(row["payload"])
        require(row["seq"] == count and record["prior"] == prev and record["seq"] == count
                and hmac.compare_digest(tag(keys.ledger, "event", record), row["mac"]), "ledger")
        prev = row["mac"]
    return count, prev


def append(db, keys, head, event):
    count, prev = head
    record = {"seq": count+1, "prior": prev, "event": event}
    db.execute("INSERT INTO ledger VALUES (?,?,?)",
               (count+1, canonical(record).decode(), tag(keys.ledger, "event", record)))


def release(path, keys, ctx, observation, receipt):
    """Commit one local transition. A storage failure leaves the caller with UNKNOWN."""
    try:
        with contextlib.closing(connect(path)) as db:
            db.execute("BEGIN IMMEDIATE")
            try:
                head = audit(db, keys)
                ev = verified(keys.gateway, "observation", observation)
                grant = verified(keys.approver, "approval", receipt)
                instance = db.execute("SELECT id FROM instance").fetchone()[0]
                require(ev["v"] == grant["v"] == 1 and ev["instance"] == grant["instance"]
                        == instance and ev["ctx"] == grant["ctx"] == ctx, "scope")
                require(grant["issued"] <= int(time.time()) < grant["expires"], "time")
                require(grant["evidence"] == digest(canonical(observation))
                        and grant["args_sha256"] == digest(canonical(ev["args"]))
                        and grant["tool"] == ev["tool"] and grant["resource"] == ev["resource"]
                        == check_action(ev["tool"], ev["args"]), "binding")
                used = db.execute("SELECT 1 FROM actions WHERE id=? OR nonce=?",
                                  (grant["action"], grant["nonce"])).fetchone()
                require(used is None, "consumed")
                return apply_authorized(db, keys, head, ctx, grant, ev, digest(canonical(receipt)))
            except Hold as exc:
                db.rollback()
                return {"status": "HELD", "reason": str(exc)}
    except (sqlite3.Error, OSError, RecursionError, ValueError, KeyError, TypeError):
        return {"status": "UNKNOWN", "reason": "evidence_or_storage_unavailable"}


def apply_authorized(db, keys, head, ctx, grant, ev, receipt_digest):
    """Internal transaction body. Called only after authorization under the writer lock."""
    args, tool = ev["args"], ev["tool"]
    if tool == "stage_cart_item":
        sql, values, outcome = "SET version=version+1", (), "STAGED"
    else:
        new_value = {k: args[k] for k in ADDRESS} if tool == "modify_user_address" else args["quantity"]
        sql, values, outcome = "SET version=version+1,value=?", (canonical(new_value).decode(),), "COMMITTED"
    updated = db.execute("UPDATE resource " + sql + " WHERE id=? AND version=?",
                         (*values, grant["resource"], grant["version"]))
    require(updated.rowcount == 1, "state_version")
    new_version = grant["version"] + 1
    row = (grant["action"], grant["nonce"], ctx["principal"], ctx["session"], ctx["intent"],
           grant["resource"], new_version, outcome, grant["evidence"], receipt_digest)
    db.execute("INSERT INTO actions VALUES (?,?,?,?,?,?,?,?,?,?)", row)
    if outcome == "STAGED":
        db.execute("INSERT INTO pending VALUES (?,?)", (grant["action"], canonical(args).decode()))
    append(db, keys, head, dict(ctx=ctx, action=grant["action"], status=outcome, evidence=grant["evidence"],
                                receipt=receipt_digest, resource=grant["resource"], version=new_version))
    db.commit()
    return {"status": outcome, "action": grant["action"], "version": new_version}


def reconcile(path, keys, ctx, action):
    """Return the historical outcome for this context, after loss of an acknowledgement."""
    try:
        with contextlib.closing(connect(path)) as db:
            db.execute("BEGIN")
            audit(db, keys)
            row = db.execute("SELECT * FROM actions WHERE id=? AND who=? AND scope=? AND intent=?",
                             (action, ctx["principal"], ctx["session"], ctx["intent"])).fetchone()
            if row:
                event = dict(ctx=ctx, action=action, status=row["outcome"], evidence=row["evidence"],
                             receipt=row["receipt"], resource=row["resource"], version=row["version"])
                if any(json.loads(r[0])["event"] == event for r in db.execute("SELECT payload FROM ledger")):
                    return {"status": row["outcome"], "action": action, "version": row["version"]}
    except (sqlite3.Error, OSError, KeyError, TypeError, ValueError):
        pass
    return {"status": "UNKNOWN", "reason": "no_verified_outcome"}
