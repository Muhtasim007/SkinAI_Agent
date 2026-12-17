"""Paired workload sensitivity. Positive values favor queuing. All inputs in integer microseconds."""
from fractions import Fraction as F
from itertools import product


def vertices(pairs):
    # x_i is the fraction of block i assigned to shared-product bursts.
    # Fix the mean x_i at p, and allow arbitrary dependence on the block.
    increments = sorted(hot - spread for hot, spread in pairs)
    loss = sum(spread for _, spread in pairs)
    n = len(pairs)
    yield F(0), F(loss, n)
    for i, change in enumerate(increments, 1):
        loss += change
        yield F(i, n), F(loss, n)


def safe_intervals(points):
    """Return the closed connected components where linear interpolation is >= 0."""
    parts = []
    for (x, a), (y, b) in zip(points, points[1:]):
        if max(a, b) < 0:
            continue
        if min(a, b) < 0:
            root = x + (y-x)*a/(a-b)
            if a < 0:
                x = root
            else:
                y = root
        if parts and parts[-1][1] == x:
            parts[-1][1] = y
        else:
            parts.append([x, y])
    return parts


def describe(pairs):
    profile = list(vertices(pairs))
    global_mix = [profile[0],profile[-1]]
    return dict(pairs_us=pairs, worst_us=[[str(p),str(y)] for p,y in profile],
                independent=[[str(x),str(y)] for x,y in safe_intervals(global_mix)],
                dependent=[[str(x),str(y)] for x,y in safe_intervals(profile)])


def check():
    # Each row has three possible levels of hot exposure. Exhaust the 27 assignments.
    # The fractional lower bound is attained on this grid at p in {0,1/6,...,1}.
    checked = 0
    assignments = list(product(range(3), repeat=3))
    for vals in product((-1,0,1),repeat=6):
        pairs = list(zip(vals[::2],vals[1::2]))
        points = list(vertices(pairs))
        safe = safe_intervals(points)
        exact = {}
        for weights in assignments:
            m = sum(weights)
            value = sum(x*h+(2-x)*s for x,(h,s) in zip(weights,pairs))
            exact[m] = min(value, exact.get(m,value))
        for m, value in exact.items():
            i=m//2
            y=points[i][1] if m%2==0 else (points[i][1]+points[i+1][1])/2
            assert F(value,6)==y
            assert any(a<=F(m,6)<=b for a,b in safe)==(value>=0)
            checked+=1
    # Independent mixing can predict no cost while block-dependent mixing loses.
    assert safe_intervals(list(vertices([(1,-1),(-1,1)]))) == [[0,0],[1,1]]
    return checked


if __name__=="__main__":
    if not __debug__:
        raise RuntimeError("Enable assertions")
    print(check())
