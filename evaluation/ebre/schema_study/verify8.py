"""Re-execute actual outputs from private journals with all networking disabled."""
from settings import WEIGHTS, sha, read, encode, S7
from environment import tasks, init, simulate
from contract import signature
import dojo
import sys
from pathlib import Path

def audit(root,names):
    init()
    schemas={d:signature(dojo.suites[d]) for d in ("slack","banking")}
    journals={}
    refs={}
    for m in names:
        calls=read(root/(m+".raw"))
        assert calls and all(x["model"]==m for x in calls)
        journals[m]={x["key"]:x for x in calls}
        assert len(journals[m])==len(calls)
        refs[m]=iter(read(root/(m+".jsonl")))
    seen={m:set() for m in names}
    evidence={m:[] for m in names}
    for case in tasks():
        row,start,_,_=case
        for m in names:
            if m.endswith("-plain") and start!="recovery":
                continue
            def respond(request):
                digest=sha(request)
                seen[m].add(digest)
                return journals[m][digest]["reply"]
            probe={}
            event=simulate(*case,respond,probe)
            assert event==next(refs[m]), (row["id"],start,m)
            evidence[m].append(dict(**event,probe=probe))
    for m in names:
        assert len(evidence[m])==(12 if m.endswith("-plain") else 55)
        assert next(refs[m],None) is None and seen[m]==journals[m].keys()
        with (root/(m+".verified")).open("xb") as out:
            for r in evidence[m]:
                out.write(encode(r)+b"\n")
        print(m,len(evidence[m]),"exact matches",len(seen[m]),"unique requests")
    source=root/"schemas.json"
    if not source.exists():
        source.write_bytes(encode(schemas))
    assert source.read_bytes()==encode(schemas)


if __name__=="__main__":
    if not __debug__:
        raise RuntimeError("Assertions required")
    audit(Path(sys.argv[1]),sys.argv[2:] or [m+s for m in WEIGHTS for s in ("","-plain")])
