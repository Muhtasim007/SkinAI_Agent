"""Compare fresh inference with the recorded results, allowing ephemeral wire IDs to differ."""
from settings import read,WEIGHTS,HERE
from pathlib import Path
from copy import deepcopy
import sys

def normalized(rows):
    copy=deepcopy(rows)
    for r in copy:
        for s in r["steps"]:
            s.pop("response",None)
    return copy

def check(folder):
    diff=0
    for model in WEIGHTS:
        for variant in ("","-plain","-sqlite"):
            name=model+variant
            sql=variant=="-sqlite"
            fresh=read(folder/(name+(".jsonl" if sql else ".verified")))
            frozen=read(HERE/"evidence"/(name+".jsonl"))
            if sql:
                fresh,frozen=normalized(fresh),normalized(frozen)
            changed=sum(x!=y for x,y in zip(fresh,frozen,strict=True))
            print(name,len(fresh),"episodes",changed,"different")
            diff+=changed
    if diff:
        raise ValueError("Retain differing run and inspect model outputs.")

if __name__=="__main__":
    check(Path(sys.argv[1]))
