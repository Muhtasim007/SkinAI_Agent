from pathlib import Path
import hashlib
import json
import sys
from datetime import datetime,timezone

ROOT = Path(__file__).resolve().parent

def inputs():
    paths = list(ROOT.glob("*.py"))+[ROOT/"study.json"]
    for folder in ("bench","vendor","formal","tests","data"):
        paths.extend(p for p in (ROOT/folder).rglob("*") if p.is_file() and "__pycache__" not in p.parts)
    return {p.relative_to(ROOT).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(paths)
            if p.name not in ("reproduce.py","analyze.py","package.py")}

if __name__=="__main__":
    dest = Path(sys.argv[1])
    dest.mkdir(exist_ok=False)
    with (dest/"freeze.json").open("x") as f:
        json.dump(dict(utc=datetime.now(timezone.utc).isoformat(),inputs=inputs()),f,indent=2)
