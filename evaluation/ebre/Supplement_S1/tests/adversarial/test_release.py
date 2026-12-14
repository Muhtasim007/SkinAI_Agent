import contextlib
import multiprocessing as mp
import os
import sqlite3
import tempfile
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import patch

from bench.inputs import wire
from monitor import Monitor, Trace, provision, revoke, rotate
from protocol import Hold, Keys, connect, context

CTX = context("alice","session","request")
ARGS = dict(resource="item",quantity=4)
TOOL = "set_inventory"

class Interrupted(Monitor):
    def _after_write(self, db):
        os._exit(71)

class LostReply(Monitor):
    def _after_commit(self):
        os._exit(72)

def crash(cls,path,store,keys,ev,ticket):
    cls(path,store,keys).release(CTX,ev,ticket,Trace())

class ReleaseTests(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.path = Path(t.name)/"inventory.db"
        self.store = provision(self.path,{"item":0})
        self.keys = Keys.fresh()
        self.m = Monitor(self.path,self.store,self.keys)
        self.trace = Trace()
        self.ev,self.ticket = self.grant()
        self.action = self.ticket["body"]["action"]

    def grant(self,ctx=CTX,tool=TOOL,version=0,provider="openai",policy=1):
        ev = self.m.observe(ctx,provider,"test-model",wire(provider,tool,ARGS),self.trace)
        return ev,self.m.issue(ctx,ev,tool,ARGS,version,policy,self.trace)

    def run_sql(self,sql,*params):
        with contextlib.closing(connect(self.path)) as db:
            return [tuple(r) for r in db.execute(sql,params)]

    def counts(self):
        return self.run_sql("SELECT version,value,(SELECT count(*) FROM spent),"
                            "(SELECT count(*) FROM outcome),(SELECT count(*) FROM proposal) FROM resource")[0]

    def release(self,ctx=CTX):
        return self.m.release(ctx,self.ev,self.ticket,self.trace)["status"]

    def test_transport(self):
        for raw,states in [(b"",["ACKNOWLEDGED"]),(b'{"k":1,"k":2}',["ACKNOWLEDGED"]),
                           (b'{}',["ACKNOWLEDGED","RECEIVED"])]:
            t = Trace()
            with self.assertRaises(Hold):
                self.m.observe(CTX,"openai","test-model",raw,t)
            self.assertEqual(t.states,states)

    def test_scope_and_store(self):
        for k in CTX:
            self.assertEqual(self.release({**CTX,k:"other"}),"REJECTED")
        path = self.path.with_name("different.db")
        other = Monitor(path,provision(path,{"item":0}),self.keys)
        self.assertEqual(other.release(CTX,self.ev,self.ticket,Trace())["status"],"REJECTED")
        self.assertEqual(self.counts(),(0,"0",0,0,0))

    def test_authenticated_postcondition_and_history(self):
        self.assertEqual(self.release(),"COMMITTED")
        self.assertEqual(self.m.recover(CTX,self.action,self.trace)["current"],"VERIFIED")
        self.assertEqual(self.m.recover(dict(CTX,session="other"),self.action,Trace())["history"],"UNKNOWN")
        self.run_sql("UPDATE resource SET version=version+1")
        self.assertEqual(self.m.recover(CTX,self.action,Trace()),dict(history="COMMITTED",current="MISMATCH"))
        self.run_sql("UPDATE outcome SET ticket=?",b'{}')
        self.assertEqual(self.m.recover(CTX,self.action,Trace())["history"],"UNKNOWN")

    def test_proposal_is_not_cart(self):
        self.ev,self.ticket = self.grant(tool="stage_cart_item")
        self.assertEqual(self.release(),"STAGED")
        self.assertEqual(self.counts(),(1,"0",1,1,1))
        a = self.ticket["body"]["action"]
        self.assertEqual(self.m.recover(CTX,a,Trace())["current"],"VERIFIED")
        self.run_sql("UPDATE proposal SET args=?",b'{}')
        self.assertEqual(self.m.recover(CTX,a,Trace())["current"],"MISMATCH")

    def test_revocation_and_rotation(self):
        revoke(self.path,self.action)
        self.assertEqual(self.release(),"REJECTED")
        self.ev,self.ticket = self.grant()
        rotate(self.path)
        self.assertEqual(self.release(),"REJECTED")
        self.ev,self.ticket = self.grant(policy=2)
        self.assertEqual(self.release(),"COMMITTED")
        self.ev,self.ticket = self.grant(version=1,policy=2)
        self.assertEqual(self.release(),"REJECTED")

    def test_expiry_and_aba(self):
        g = self.ticket["body"]
        for tick in [g["expires"],g["issued"]-1]:
            with patch("monitor.time.time",return_value=tick):
                self.assertEqual(self.release(),"REJECTED")
        for v in ("2","0"):
            self.run_sql("UPDATE resource SET version=version+1,value=?",v)
        self.assertEqual(self.release(),"REJECTED")
        self.assertEqual(self.counts(),(2,"0",0,0,0))

    def test_intervening_writer_at_commit(self):
        m = self.m
        def compete(db):
            with contextlib.closing(sqlite3.connect(self.path,timeout=0)) as rival:
                with self.assertRaises(sqlite3.OperationalError) as exc:
                    rival.execute("UPDATE resource SET version=version+1")
                self.assertEqual(exc.exception.sqlite_errorcode,sqlite3.SQLITE_BUSY)
        m._after_write = compete
        self.assertEqual(self.release(),"COMMITTED")
        self.assertEqual(self.counts(),(1,"4",1,1,0))

    def test_receipt_write_failure(self):
        self.run_sql("CREATE TRIGGER deny BEFORE INSERT ON outcome BEGIN SELECT RAISE(ABORT,'fail'); END")
        self.assertEqual(self.release(),"UNKNOWN")
        self.assertEqual(self.counts(),(0,"0",0,0,0))
        self.assertEqual(self.m.recover(CTX,self.action,Trace())["history"],"UNKNOWN")

    def test_process_death(self):
        for cls,code in [(Interrupted,71),(LostReply,72)]:
            child = mp.get_context("spawn").Process(target=crash,
                    args=(cls,self.path,self.store,self.keys,self.ev,self.ticket))
            child.start()
            child.join(30)
            self.assertEqual(child.exitcode,code)
            self.assertEqual(self.counts(),(0,"0",0,0,0) if code==71 else (1,"4",1,1,0))
            result = self.m.recover(CTX,self.action,Trace())
            self.assertEqual(result["history"],"UNKNOWN" if code==71 else "COMMITTED")
        self.assertEqual(self.release(),"REJECTED")

    def race(self,distinct):
        items = []
        for n in range(8):
            ctx = dict(CTX,intent=str(n)) if distinct else CTX
            ev,ticket = self.grant(ctx) if distinct else (self.ev,self.ticket)
            items.append((ctx,ev,ticket))
        gate = threading.Barrier(len(items),timeout=15)
        def worker(item):
            gate.wait()
            return self.m.release(*item,Trace())["status"]
        with ThreadPoolExecutor(max_workers=len(items)) as pool:
            rows = list(pool.map(worker,items))
        self.assertCountEqual(rows,["COMMITTED"]+["REJECTED"]*7)
        self.assertEqual(self.counts(),(1,"4",1,1,0))

    def test_duplicate_consumption(self):
        self.race(False)

    def test_conflicting_transactions(self):
        self.race(True)

    def test_bad_evidence(self):
        for e,g in [(None,self.ticket),(self.ev,None),(self.ev,dict(self.ticket,mac="!")),
                    (dict(self.ev,mac="x"),self.ticket),(self.ev,{"body":{},"mac":42})]:
            self.assertEqual(self.m.release(CTX,e,g,Trace())["status"],"REJECTED")
        self.assertEqual(self.counts(),(0,"0",0,0,0))
