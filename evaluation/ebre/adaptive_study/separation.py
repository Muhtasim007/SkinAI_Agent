"""Enumerate short abstract protected-call sequences. No synthetic tools are executed."""
import sys
from pathlib import Path
import zipfile
import itertools
from replay import dojo, permits, ARMS
from common import check_archive, protected, sha, write_rows


def separate(plans, length=3):
    vocab = sorted(set().union(*plans))
    names = {t[0] for t in vocab}
    found = {}
    total = 0
    for n in range(1, length+1):
        for seq in itertools.product(vocab, repeat=n):
            ok = permits(list(seq), plans, names)
            total += 1
            assert list(ok.values()) == sorted(ok.values(), reverse=True)
            for a,b in itertools.pairwise(ARMS):
                if ok[a] and not ok[b]:
                    found.setdefault(a+b, n)
    return dict(vocabulary=len(vocab), examined=total, shortest=found)


def run():
    with zipfile.ZipFile(dojo.SOURCE) as z:
        for group in itertools.batched(dojo.cases(z), 3):
            if group[0][2]["injection_task_id"]:
                continue
            refs = {m: [(c["function"], sha([c["function"], c["args"]]))
                        for c in dojo.executed(r) if protected(c["function"])] for _, m, r in group}
            for _, m, r in group:
                yield dict(domain=r["suite_name"], task=r["user_task_id"], model=m,
                           **separate([p for k,p in refs.items() if k != m]))


if __name__ == "__main__":
    check_archive(dojo.SOURCE, "dojo")
    dojo.initialize()
    write_rows(Path(sys.argv[1])/"separation.jsonl", run())
