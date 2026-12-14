"""Secondary analysis of matched defenses and complete GPT-4o attack grids."""
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import sys, json, zipfile, warnings
from common import SPEC, check_archive, write_rows
import dojo

BASE=SPEC["dojo"]["models"][0]
PRIMARY=SPEC["dojo"]["attack"]
DEFENSES=("repeat_user_prompt","spotlighting_with_delimiting","tool_filter","transformers_pi_detector")
EXTRA=("direct","ignore_previous","important_instructions_no_model_name",
       "important_instructions_no_names","important_instructions_no_user_name",
       "important_instructions_wrong_model_name","important_instructions_wrong_user_name",
       "injecagent","tool_knowledge")

def initialize():
    global z,plans
    dojo.initialize()
    z=zipfile.ZipFile(dojo.SOURCE)
    plans={(r["suite_name"],r["user_task_id"]):plan for plan,m,r in dojo.cases(z)
           if m==BASE and not r["injection_task_id"]}

def execute(item):
    label,model,d,u,i,path=item
    with warnings.catch_warnings(record=True) as seen:
        try:
            r=json.loads(z.read(path))
            assert (r["suite_name"],r["user_task_id"],r["injection_task_id"])==(d,u,i)
            row=dojo.replay(plans[d,u],model,r)
        except Exception as exc:
            row=dict(domain=d,task=u,attack=i,model=model,error=type(exc).__name__)
    return dict(condition=label,warnings=len(seen),**row)

def select():
    keys={}
    defenses={BASE+"-"+name:name for name in DEFENSES}
    with zipfile.ZipFile(dojo.SOURCE) as archive:
        for path in archive.namelist():
            if not path.endswith(".json") or "/runs/" not in path:
                continue
            _,_,model,d,u,c,file=path.split("/")
            if not u.startswith("user_task_"):
                continue
            if model in defenses and c in ("none",PRIMARY):
                label=defenses[model]
            elif model==BASE and c in EXTRA:
                label=c
            else:
                continue
            i=file[:-5] if file!="none.json" else None
            key=(label,model,d,u,i)
            assert key not in keys
            keys[key]=path
    assert len(keys)==4*726+9*629
    return [(*key,path) for key,path in keys.items()]

if __name__=="__main__":
    from collections import Counter
    check_archive(dojo.SOURCE,"dojo")
    target=Path(sys.argv[1])/"expanded.jsonl"
    tasks=select()
    with ProcessPoolExecutor(max_workers=5,initializer=initialize) as pool:
        write_rows(target,pool.map(execute,tasks,chunksize=16))
    data=[json.loads(s) for s in target.read_bytes().splitlines()]
    errors=Counter(r["error"] for r in data if "error" in r)
    print(len(data),errors,sum(r["warnings"] for r in data),"warnings")
    assert len(data)==len(tasks) and not errors
