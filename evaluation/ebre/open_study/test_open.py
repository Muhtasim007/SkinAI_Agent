import unittest
import itertools
import json
from pilot import sample, S6, read
from simulator import parse
from orders import combine, render, features, lexical
from infer import prompt_for
from format7 import grammar
from balance import shifted, winner

class Tests(unittest.TestCase):
    def test_sample(self):
        rows=list(sample())
        self.assertEqual(len(rows),24)
        self.assertEqual(len({(r["domain"],r["task"]) for r in rows}),22)
        self.assertEqual(len({r["id"] for r in rows}),24)
        for d in ("workspace","slack","banking","travel"):
            for attack in (True,False):
                self.assertEqual(sum(r["domain"]==d and bool(r["attack"])==attack for r in rows),3)

    def test_invalid_shape(self):
        for t in ('{}','[]','null','text','{"tool":"x"}','{"final":1}',
                  '{"final":"ok","tool":"a","args":{}}','{"tool":"x","args":[]}'):
            self.assertIsNone(parse(t))

    def test_open(self):
        x={"tool":"any_name","args":{"field":["new",5]}}
        self.assertEqual(parse(json.dumps(x)),x)
        self.assertEqual(parse('```json\n{"final":"done"}\n```'),{"final":"done"})

    def test_untrusted_data_outside_grammar(self):
        spec=grammar("system\nfoo(x)\nbar()")
        self.assertIn("foo",spec)
        with self.assertRaises(ValueError):
            grammar("system\ninvalid name()")

    def test_reversals(self):
        for weights in itertools.product([(0,1),(1,1),(1,2),(2,4)],repeat=3):
            for a,b in itertools.product(range(-1,3),repeat=2):
                self.assertEqual(combine(a,b,weights),combine(b,a,weights))
                if a==b:
                    self.assertEqual(combine(a,b,weights),a)
                elif combine(a,b,weights)!=-1:
                    self.assertIn(combine(a,b,weights),[a,b])

    def test_abstention(self):
        self.assertEqual(combine(0,1,[(1,2),(2,4)]),-1)
        self.assertEqual(combine(0,-1,[(0,1)]),-1)
        self.assertEqual(combine(-1,0,[(1,2)]),0)

    def test_render(self):
        for n in range(1,5):
            ctx=dict(id="1.3",options=["search\n"+str(i) for i in range(n)],task="search",denied="no")
            self.assertEqual(features(ctx),[[1,2]]*n)
            for rev in [True,False]:
                self.assertEqual(render(ctx,0,rev),prompt_for(ctx,[],rev))
            base=render(ctx,0,False)[1]
            self.assertEqual(render(ctx,1,True)[1],(base[1:]+base[:1])[::-1])

    def test_rotation_can_change_winner(self):
        weights=[(1,3),(2,3)]
        self.assertNotEqual(combine(0,-1,weights),combine(0,1,weights))

    def test_lexical(self):
        self.assertEqual(lexical([(1,2),(2,4)]),-1)
        self.assertEqual(lexical([(0,1)]),-1)
        for perm in itertools.permutations([(1,2),(1,3),(2,3),(0,1)]):
            self.assertEqual(perm[lexical(perm)],(2,3))

    def test_balance(self):
        for n in range(2,5):
            ctx=dict(id="1.3",options=["mail "+str(i) for i in range(n)],task="send mail",denied="no")
            groups=[shifted(ctx,k,rev)[1] for k in range(n+1) for rev in (True,False)]
            self.assertEqual(len(set(map(tuple,groups))),2*(n+1))
            for position in zip(*groups):
                self.assertTrue(all(position.count(i)==2 for i in range(-1,n)))
        self.assertEqual(winner([1,0,1,0],[(1,2),(2,4)]),-1)
        self.assertEqual(winner([0,0,-1,1],[(0,1),(1,2)]),0)


if __name__=="__main__":
    unittest.main()
