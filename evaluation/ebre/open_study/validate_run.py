"""Compare the recorded hashes and every new row. Never overwrite frozen evidence."""
from pathlib import Path
import json
import sys
from pilot import read, S6, sha
from analysis7 import E, MODES, MODELS, calculate

def validate_files(run,folder):
    check=json.loads((run/"checks.json").read_bytes())
    assert check["verified"]=={"generation":96,"structured":32,"required":16}
    for key,n in [("branches",2178),("tau",1980),("defenses",2904),("separation",291)]:
        recorded=check["repeat"][key]
        assert recorded==dict(rows=n,sha256=sha(read(S6/"evidence"/(key+".jsonl"))))
    assert check==json.loads((folder/"checks.json").read_bytes())
    return check


if __name__=="__main__":
    if not __debug__:
        raise RuntimeError("run without -O")
    root=Path(sys.argv[1]) if len(sys.argv)>1 else E
    validate_files(root,E)
    assert calculate(E)==json.loads((E/"results.json").read_bytes())
    if root!=E:
        unequal=[]
        for model in MODELS:
            for mode in (*MODES,"orders","balance"):
                name=model+"-"+mode+".jsonl"
                fresh=root/"repeat"/name if mode in ("orders","balance") else root/mode/(model+".jsonl")
                have,expect=read(fresh),read(E/name)
                count=sum(x!=y for x,y in zip(have,expect,strict=True))
                print(name,count,"different rows of",len(expect))
                if count:
                    unequal.append(name)
        if unequal:
            raise ValueError("Model output differences. Retain the new run for inspection.")
    print("Compared upstream replay digests and all available S7 evidence.")
