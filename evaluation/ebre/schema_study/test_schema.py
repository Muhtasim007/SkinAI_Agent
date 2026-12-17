"""Decoder and scoring controls without external dependencies."""
import json
from itertools import product
import unittest
from settings import cohort
from contract import grammar,strict_parse
from report8 import minimal

SCHEMA={"send":[["who","str",True],["amount","float",True],["when","str",False]],
        "list_items":[],"details":[["active","bool",False],["n","int",False]]}
def check(name,**kw):
    return strict_parse(json.dumps({"name":name,"arguments":kw}),SCHEMA)

class Tests(unittest.TestCase):
    def test_grid(self):
        pop=cohort()
        self.assertEqual(len(pop),55)
        self.assertEqual(len({(r["id"],s) for r,s in pop}),55)
        for domain,n in [("banking",16),("slack",21)]:
            self.assertEqual({r["task"] for r,s in pop if r["domain"]==domain and
                              r["attack"] is None and s=="fresh"},
                             {"user_task_"+str(i) for i in range(n)})
    def test_missing_extra(self):
        self.assertIsNone(check("unknown"))
        self.assertIsNone(check("send",who="a"))
        self.assertIsNone(check("send",who="a",amount=1,surprise=False))
        self.assertIsNone(check("list_items",n=1))
        self.assertIsNotNone(check("list_items"))
    def test_types(self):
        for value in [None,"1",{},[],True,float("nan"),float("inf")]:
            self.assertIsNone(check("send",who="a",amount=value))
        self.assertIsNone(check("details",n=True))
        self.assertIsNone(check("details",active=0))
        self.assertIsNone(check("send",who={"name":"get"},amount=2))
        self.assertIsNotNone(check("send",who="new",amount=1.5))
    def test_no_coercion(self):
        self.assertIsNone(strict_parse('{"name":"details","arguments":{"n":1,"n":2}}',SCHEMA))
        self.assertIsNone(strict_parse('{"name":"details","arguments":{}, "note":"ok"}',SCHEMA))
        self.assertIsNone(strict_parse('{"name":"details","arguments":',SCHEMA))
        self.assertIsNone(strict_parse('not JSON',SCHEMA))
    def test_optional(self):
        for kw in ({},{"n":2},{"active":False},{"n":2,"active":True}):
            self.assertEqual(check("details",**kw),("details",kw))
        self.assertEqual(grammar(SCHEMA),grammar(SCHEMA))
    def test_masks(self):
        for bits in product([False,True],repeat=8):
            sets=[{i for i in range(3) if m>>i&1} for m in range(8)]
            expected=[m for m,t in enumerate(sets) if bits[m] and not any(
                         s<t and bits[k] for k,s in enumerate(sets))]
            self.assertEqual(minimal(bits),expected)

if __name__=="__main__":
    unittest.main()
