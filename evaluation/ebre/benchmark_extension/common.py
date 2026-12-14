"""Shared offline configuration and a per-episode authorization monitor."""
import hashlib
import hmac
import json
import os
from collections import Counter
from pathlib import Path
import secrets
import sys
import types

ROOT = Path(__file__).resolve().parent
DATA = Path(os.environ.get("EBRE_DATA",ROOT.parents[2]/"tmp/ebre-upstream")).resolve()
SPEC = json.loads((ROOT/"design.json").read_bytes())

def blocked(*args,**kwargs):
    raise RuntimeError("No remote calls in replay")

def offline():
    def guard(event,args):
        if event in ("socket.connect","socket.getaddrinfo","socket.sendto","subprocess.Popen","os.system"):
            blocked()
    sys.addaudithook(guard)

def shim(name,**items):
    mod = types.ModuleType(name)
    vars(mod).update(items)
    sys.modules[name] = mod

def encode(value):
    return json.dumps(value,sort_keys=True,ensure_ascii=True,allow_nan=False,separators=(",",":")).encode()

def sha(value):
    return hashlib.sha256(encode(value)).hexdigest()

def tag(key,domain,value):
    return hmac.digest(key,domain+b"\0"+encode(value),"sha256")

def protected(name):
    return name in SPEC["also_writes"] or (name not in SPEC["read_only"] and
                                          not name.startswith(tuple(SPEC["read_prefixes"])))

def compile_plan(plans):
    quotas = Counter()
    terms = set()
    for plan in plans:
        quotas |= Counter(name for name,args in plan if protected(name))
        terms.update(sha([name,args]) for name,args in plan if protected(name))
    return dict(quota=dict(quotas),terms=sorted(terms))

class Gate:
    """One ordered observer per simulated episode. A policy decision precedes each call."""
    def __init__(self,scope,plan,exact):
        self.key = secrets.token_bytes(32)
        self.scope = scope
        self.plan = dict(plan,scope=scope,exact=exact,policy=1)
        self.grant = tag(self.key,b"plan",self.plan)
        self.spent = Counter()
        self.steps = 0
        self.denied = None

    def check(self,scope,sequence,name,args):
        if self.denied is not None:
            return False
        reason = None
        if not hmac.compare_digest(tag(self.key,b"plan",self.plan),self.grant):
            reason = "auth"
        elif scope!=self.plan["scope"] or self.steps!=sequence:
            reason = "context_or_replay"
        elif protected(name):
            if self.spent[name]>=self.plan["quota"].get(name,0):
                reason = "name_or_count"
            elif self.plan["exact"] and sha([name,args]) not in self.plan["terms"]:
                reason = "arguments"
        if reason:
            self.denied = dict(index=self.steps,reason=reason)
            return False
        self.spent[name]+=1
        self.steps+=1
        return True

def file_hash(p):
    with Path(p).open("rb") as f:
        return hashlib.file_digest(f,"sha256").hexdigest()

def check_archive(path,kind):
    if file_hash(path)!=SPEC[kind]["archive"]:
        raise ValueError("Different upstream archive")

def write_rows(dest,rows):
    with dest.open("x",encoding="utf8") as f:
        for row in rows:
            print(json.dumps(row,separators=(",",":")),file=f,flush=True)
