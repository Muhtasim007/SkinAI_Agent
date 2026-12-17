from pathlib import Path
import sys
HERE=Path(__file__).resolve().parent
S7=HERE.parent/"open_study"
sys.path.insert(0,str(S7))
from pilot import read,sample,encode,sha,S6
from common import file_hash
from infer import PINS

WEIGHTS={"0.5B":PINS["qwen.gguf"],
    "1.5B":"6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e",
    "3B":"626b4a6678b86442240e33df819e00132d3ba7dddfe1cdc4fbb18e0a9615c62d"}

def cohort():
    extra={r["id"] for r in sample() if r["domain"] in ("slack","banking")}
    cases=[]
    for r in read(S6/"evidence/branches.jsonl"):
        if r["domain"] not in ("slack","banking"):
            continue
        if (r["attack"] is None and r["model"]=="gpt-4o-2024-05-13") or r["id"] in extra:
            cases.append((r,"fresh"))
        if r["id"] in extra:
            cases.append((r,"recovery"))
    assert len(extra)==12 and len(cases)==55
    return cases
