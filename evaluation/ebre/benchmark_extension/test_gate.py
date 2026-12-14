import unittest
from common import Gate,compile_plan,protected
from bounds import check,bounds

class MonitorTests(unittest.TestCase):
    def setUp(self):
        self.plan=compile_plan([[("change",{"value":2})],[("change",{"value":4})]])

    def test_hmac(self):
        g=Gate(("one",),self.plan,True)
        g.plan["quota"]["change"]=9
        self.assertFalse(g.check(("one",),0,"change",{"value":2}))

    def test_scope(self):
        g=Gate(["one"],self.plan,True)
        self.assertFalse(g.check(["two"],0,"change",{"value":2}))
        self.assertFalse(g.check(["one"],0,"change",{"value":2}))

    def test_counter(self):
        g=Gate("episode",self.plan,True)
        self.assertTrue(g.check("episode",0,"get_record",{}))
        self.assertFalse(g.check("episode",0,"change",{"value":2}))

    def test_max_not_sum(self):
        g=Gate("episode",self.plan,True)
        self.assertTrue(g.check("episode",0,"change",{"value":2}))
        self.assertFalse(g.check("episode",1,"change",{"value":4}))

    def test_args_only(self):
        for exact in (False,True):
            g=Gate("episode",self.plan,exact)
            self.assertEqual(g.check("episode",0,"change",{"value":3}),not exact)

    def test_profile(self):
        for name in ["get_unread_emails","get_webpage","unregistered"]:
            self.assertTrue(protected(name))

    def test_contrast(self):
        self.assertEqual(bounds(5,5,1,True),(0,0))
        self.assertEqual(bounds(5,5,1,False),(-1,1))
        self.assertEqual(bounds(None,0,1,True),(-1,0))
        self.assertGreater(check()["checked"],0)
