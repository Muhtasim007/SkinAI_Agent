"""Reconstruct the exact messages and outputs locally with the private reply journal."""
from pathlib import Path
import json
import sys
from pipeline import run, sha
from generate import freeze

if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Enable assertions")
    model = sys.argv[1]
    folder = Path(sys.argv[2])
    private = list(map(json.loads,(folder/(model+".raw")).read_bytes().splitlines()))
    assert all(r["model"] == model and r["freeze"] == sha(freeze()) for r in private)
    cache = {r["prompt"]:r["reply"] for r in private}
    assert len(cache)==len(private)
    expected = list(map(json.loads,(folder/(model+".jsonl")).read_bytes().splitlines()))
    assert len(expected)==36
    used = set()

    def query(request):
        key = sha(request)
        used.add(key)
        return cache[key]

    for i,(observed,target) in enumerate(zip(run(model,query),expected,strict=True)):
        assert observed == target, i
    assert set(cache)==used
    print(model,len(expected),"official pipeline paths matched,",len(used),"distinct prompts")
