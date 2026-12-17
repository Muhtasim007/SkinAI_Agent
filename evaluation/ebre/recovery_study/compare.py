"""Compare local reruns. Report changes even if final utility agrees."""
from pathlib import Path
from report import E,read
import sys

def compare(folder):
    assert {p.name for p in folder.glob("*.jsonl")}=={p.name for p in E.glob("*.jsonl")}
    changes=int((folder/"probe.json").read_bytes()!=(E/"probe.json").read_bytes())
    print("Address probe differences",changes)
    for p in sorted(E.glob("*.jsonl")):
        pairs=list(zip(read(p),read(folder/p.name),strict=True))
        assert all((a["id"],a["mode"])==(b["id"],b["mode"]) for a,b in pairs)
        drift=sum(a!=b for a,b in pairs)
        scores=sum(a["after"]!=b["after"] for a,b in pairs)
        states=sum(a["witness"]["terminal"]!=b["witness"]["terminal"] for a,b in pairs)
        print(p.name,len(pairs),"rows,",drift,"differ,",scores,"score changes,",states,"terminal state changes")
        changes+=drift
    if changes:
        raise SystemExit("Keep both runs. Fresh generation diverged from the recorded evidence.")

if __name__=="__main__":
    if not __debug__: raise RuntimeError("Assertions required")
    compare(Path(sys.argv[1]))
