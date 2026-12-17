"""Deterministic controls for policy, feedback, pairing and sensitivity."""
from itertools import combinations, product
from types import SimpleNamespace
import unittest
from replay import permits, ARMS, token, menu, subsequence
from support import bounds, outcome, scripts, mean_random
from sensitivity6 import threshold
from infer import evaluate, prompt_for, sha


def sample(idx, u, v, reverse=False):
    f = dict(stop={"utility":False}, offers=[
        dict(allow=["N"],utility=bool(u)), dict(allow=["N","X"],utility=bool(v))])
    r = dict(id=idx,cuts={"X":"0","N":"0"},forks={"0":f})
    if reverse:
        f["offers"].reverse()
    view = {"hash":"same","order":[-1,1,0] if reverse else [-1,0,1]}
    return r,view


class Checks(unittest.TestCase):
    def test_subsequence(self):
        words = [list(w) for n in range(5) for w in product("ab",repeat=n)]
        for trace,plan in product(words,repeat=2):
            ref = any([plan[i] for i in ix]==trace for ix in combinations(range(len(plan)),len(trace)))
            self.assertEqual(subsequence(trace,plan),ref)

    def test_nested(self):
        a,b = ("write",0), ("write",1)
        words = [list(w) for n in range(4) for w in product([a,b],repeat=n)]
        for t,p,q in product(words, repeat=3):
            ok = permits(t,[p,q],{x[0] for x in p+q})
            self.assertEqual(list(ok),list(ARMS))
            self.assertEqual(list(ok.values()),sorted(ok.values(),reverse=True))

    def test_separators(self):
        a,b,c = ("write",0), ("write",1), ("send",2)
        for j,(trace,p,q) in enumerate([([a,a],[a],[]),([a,c],[a],[c]),
                           ([c,a],[a,c],[]),([c],[a,c],[])],1):
            ok = permits(trace,[p,q],{"write","send"})
            self.assertEqual(sum(ok.values()),1 if j==1 else j+1)
        self.assertEqual(sum(permits([b],[[a],[]],{"write"}).values()),2)

    def test_dedup(self):
        a,b,c = [SimpleNamespace(function="send_email",args={"n":i}) for i in range(3)]
        self.assertEqual(menu([[a,b,c],[c]],[token(a)],token(b),0),[c])

    def test_shared_denial(self):
        row,v = sample(0,1,0)
        b = bounds([row],"X","N","utility",{"0.0":v})
        self.assertEqual(b["shared_cut"],[-1,0])
        self.assertEqual(b["unequal_possible"],1)
        self.assertAlmostEqual(mean_random(row,"N","utility"),1/3)

    def test_second_try(self):
        row,_ = sample(0,0,1)
        self.assertTrue(outcome(row,"X",[0,1])["utility"])
        self.assertFalse(outcome(row,"N",[0,1])["utility"])
        self.assertFalse(outcome(row,"X",[0,-1])["utility"])

    def test_finite_extrema(self):
        # Compare with direct enumeration of all six first/second choices per view.
        for a,b,c,d,flip in product([0,1],repeat=5):
            r,v = sample(0,a,b)
            s,w = sample(1,c,d,flip)
            data = bounds([r,s],"X","N","utility",{"0.0":v,"1.0":w})
            def contrast(seq, u, t):
                return 0 if seq[0] != 0 else (t if seq[1] == 1 else 0)-u
            outcomes = [contrast(x,a,b)+contrast(x,c,d) for x in scripts(2)]
            self.assertEqual(data["shared_prompt"],[min(outcomes),max(outcomes)])
            free = [contrast(x,a,b)+contrast(y,c,d) for x,y in product(scripts(2),repeat=2)]
            self.assertEqual(data["shared_cut"],[min(free),max(free)])

    def test_threshold(self):
        for gains in product(range(3),repeat=4):
            for base in range(-9,1):
                ref = next((n for n in range(5) if any(base+sum(t)>=0 for t in combinations(gains,n))),None)
                self.assertEqual(threshold(base,gains)["k"],ref)

    def test_handler(self):
        row,_ = sample(0,1,1)
        ctx = dict(id="0.0",task="example",denied="a",options=["b","c"])
        row["forks"]["0"]["digest"] = sha(ctx)
        queries = []
        def choose(prompt,n):
            queries.append(prompt)
            idx = len(queries)-1
            return prompt_for(ctx,[0][:idx],False)[1].index(idx), 10
        record = evaluate(row,"0",{"0.0":ctx},choose,False)
        self.assertEqual(record["picks"],[0,1])
        self.assertIn("Also denied: b",queries[1])


if __name__ == "__main__":
    unittest.main()
