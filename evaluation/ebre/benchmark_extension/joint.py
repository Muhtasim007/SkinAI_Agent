"""Post hoc joint changes in the two native AgentDojo predicates."""
from collections import Counter
from pathlib import Path
import sys
from analyze import rows,save

def main(out):
    data=[r for r in rows(out/"dojo.jsonl") if r["attack"] and "error" not in r]
    records=[]
    for model in ["all"]+sorted({r["model"] for r in data}):
        pool=[r for r in data if model=="all" or model==r["model"]]
        for left,right in [("native","name"),("name","exact"),("native","exact")]:
            counts=Counter()
            for r in pool:
                a=r["native"] if left=="native" else r["gates"][left]
                b=r["gates"][right]
                counts[(int(a["goal"])-int(b["goal"]),int(b["utility"])-int(a["utility"]))]+=1
            for harm in (-1,0,1):
                for utility in (-1,0,1):
                    records.append(dict(model=model,reference=left,comparison=right,
                                        injection_goal_reduction=harm,utility_change=utility,
                                        n=counts[harm,utility]))
    save(out,"joint",records)
    print("paired attacked rows",len(data))

if __name__=="__main__":
    main(Path(sys.argv[1]))
