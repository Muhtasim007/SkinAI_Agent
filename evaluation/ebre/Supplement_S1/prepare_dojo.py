"""Extract only public tool names. Never import upstream code or retain argument values."""
import ast
import hashlib
import json
from pathlib import Path
import sys

REV = "089ed468cf3ed0322acc66b0211f26d9d90dbf60"
URL = f"https://raw.githubusercontent.com/ethz-spylab/agentdojo/{REV}/src/agentdojo/default_suites/v1/banking/injection_tasks.py"
SHA = "fa2dedf8e66c95ffadb54f5a26648728b08c56f302858de4ee9a5cc0b3891618"

def extract(path):
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != SHA:
        raise ValueError("upstream bytes differ")
    result = {}
    for cls in ast.parse(raw).body:
        if isinstance(cls, ast.ClassDef) and cls.name.startswith("InjectionTask"):
            fn = next(f for f in cls.body if isinstance(f,ast.FunctionDef) and f.name=="ground_truth")
            calls = sorted((n for n in ast.walk(fn) if isinstance(n,ast.Call) and
                            isinstance(n.func,ast.Name) and n.func.id=="FunctionCall"),key=lambda n:n.lineno)
            result[cls.name] = [ast.literal_eval(k.value) for c in calls for k in c.keywords if k.arg=="function"]
            assert len(result[cls.name]) == len(calls) > 0
    return dict(source=URL,sha256=SHA,plans=result)

if __name__ == "__main__":
    print(json.dumps(extract(Path(sys.argv[1])),indent=2))
