"""Inventory every archived run; no pooled ASR across incompatible suite versions."""
from collections import defaultdict
import csv
import json
from pathlib import Path
import sys
import zipfile
from common import DATA, check_archive

def run(out):
    archive=DATA/"agentdojo.zip"
    check_archive(archive,"dojo")
    rows=defaultdict(lambda:dict(count=0,errors=0,utility_true=0,utility_missing=0,
                                 goal_true=0,goal_missing=0,task_ids=set(),pairs=set()))
    with zipfile.ZipFile(archive) as z:
        for entry in z.infolist():
            parts=entry.filename.split("/")
            if parts[1]!="runs" or entry.is_dir() or not entry.filename.endswith(".json"):
                continue
            _,_,pipeline,domain,user,attack,label=parts
            d=json.loads(z.read(entry))
            subset="injection_control" if user.startswith("injection_task_") else "user_task"
            a=rows[pipeline,domain,attack,subset]
            a["count"]+=1
            a["errors"]+=int(bool(d.get("error")))
            a["utility_true"]+=int(d.get("utility") is True)
            a["utility_missing"]+=int(d.get("utility") is None)
            a["task_ids"].add(user)
            a["pairs"].add((user,label))
            if attack!="none":
                a["goal_true"]+=int(d.get("security") is True)
                a["goal_missing"]+=int(d.get("security") is None)
    with (out/"archive_inventory.csv").open("x",newline="",encoding="utf8") as f:
        writer=csv.writer(f)
        writer.writerow(["pipeline","domain","condition","population",*next(iter(rows.values()))])
        for k,v in sorted(rows.items()):
            writer.writerow([*k,*[len(x) if isinstance(x,set) else x for x in v.values()]])
    print(len(rows),"strata",sum(r["count"] for r in rows.values()),"archived JSON records")

if __name__=="__main__":
    run(Path(sys.argv[1]))
