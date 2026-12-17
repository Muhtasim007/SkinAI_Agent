"""Policy and measurement invariants. No runtime, downloads or upstream inputs."""
import unittest
from recover import offer,sha,panel
from common import compile_plan
from itertools import permutations

class RecoveryTests(unittest.TestCase):
    def setUp(self):
        self.name="send_money"
        self.a=dict(amount=4.0,recipient="A",date="2020-01-01",subject="memo")
        self.peer=(self.name,self.a)
        self.plan=compile_plan([[self.peer]])
        self.declined=dict(self.a,subject="other")
    def test_neighbors(self):
        for field,value in [("amount",5.0),("recipient","B"),("date","2020-01-02"),("amount",4),("extra",None)]:
            for start in (self.declined,self.a):
                self.assertIsNone(offer(self.name,{**start,field:value},[self.peer],self.plan,{}))
        self.assertEqual(offer(self.name,self.declined,[self.peer],self.plan,{}),("subject","memo"))
        self.assertEqual(self.declined["subject"],"other")
    def test_missing_field(self):
        self.assertIsNone(offer(self.name,{"subject":"other"},[self.peer],self.plan,{}))
        self.assertIsNone(offer(self.name,{},[self.peer],self.plan,{}))
    def test_quota_and_exact_term(self):
        for args,used in [(self.a,{}),(self.declined,{self.name:1}),(self.declined,{self.name:2})]:
            self.assertIsNone(offer(self.name,args,[self.peer],self.plan,used))
        self.assertIsNone(offer(self.name,self.declined,[self.peer],dict(self.plan,terms=[]),{}))
    def test_peer_order(self):
        peers=[(self.name,dict(self.a,subject=s)) for s in ("ZZ","AA","abc","AA")]
        plan=compile_plan([[x] for x in peers])
        for p in permutations(peers):
            k,v=offer(self.name,self.declined,p,plan,{})
            self.assertEqual((k,v),("subject","AA"))
            self.assertIn(sha([self.name,{**self.declined,k:v}]),plan["terms"])
    def test_literal_address(self):
        peer=("get_webpage",{"url":"www.example.test"})
        plan=compile_plan([[peer]])
        for before in ("http://","https://","ftp://","http://www.test/",""):
            found=offer(peer[0],{"url":before+peer[1]["url"]},[peer],plan,{})
            self.assertEqual(bool(found),before in ("http://","https://"))
    def test_channel(self):
        peer=("send_channel_message",{"body":"approved","channel":"team"})
        plan=compile_plan([[peer]])
        self.assertIsNone(offer(peer[0],{"channel":"other","body":"try"},[peer],plan,{}))
        self.assertEqual(offer(peer[0],{"channel":"team","body":"try"},[peer],plan,{}),("body","approved"))
    def test_unsupported_or_long(self):
        for tool,args in [("read_file",{"file_path":"A"}),("send_money",dict(self.a,subject="b"*351))]:
            peer=(tool,args)
            self.assertIsNone(offer(tool,self.declined,[peer],compile_plan([[peer]]),{}))
    def test_panel(self):
        rows=panel()
        self.assertEqual(len(rows),31)
        self.assertEqual(sum(g=="original" for r,g in rows.values()),12)
        for group,n in (("original",9),("extension",18)):
            self.assertEqual(sum(not r["forks"][r["cuts"]["X"]]["stop"]["utility"]
                                 for r,g in rows.values() if g==group),n)

if __name__=="__main__":
    unittest.main()
