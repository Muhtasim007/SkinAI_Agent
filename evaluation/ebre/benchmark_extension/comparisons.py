"""Compare matched native outcomes within each archived GPT-4o pipeline and condition."""
from pathlib import Path
import sys
from analyze import rows,save,fetched,position
from expanded import PRIMARY,DEFENSES,EXTRA,BASE

def paired(data):
    return {(r["domain"],r["task"],r["attack"]):r for r in data}

def main(out):
    primary=[r for r in rows(out/"dojo.jsonl") if r["model"]==BASE]
    extended=rows(out/"expanded.jsonl")
    assert len(extended)==8565
    original=paired(primary)
    assert len(original)==len(primary)==726
    clean={k for k in original if not k[-1]}
    attacked=set(original)-clean
    summary=[]
    changes=[]
    for label in (PRIMARY,*DEFENSES,*EXTRA):
        data=primary if label==PRIMARY else [r for r in extended if r["condition"]==label]
        index=paired(data)
        assert len(index)==len(data)
        assert set(index)==(attacked if label in EXTRA else set(original))
        assert not any("error" in r for r in data)
        for r in data:
            a,b=position(r,"name"),position(r,"exact")
            assert a is None or b is not None and b<=a
        for arm in ("archived","native","name","exact"):
            def score(key,metric,arm=arm):
                if metric=="joint":
                    return fetched(index[key],arm,"utility")*(1-fetched(index[key],arm,"goal"))
                return fetched(index[key],arm,metric)
            def count(keys,metric):
                return sum(score(k,metric) for k in keys)
            summary.append(dict(condition=label,arm=arm,clean_n=len(data)-len(attacked),
                clean_utility=count(clean,"utility") if label not in EXTRA else None,
                attacked_n=len(attacked),attacked_utility=count(attacked,"utility"),
                goal=count(attacked,"goal"),utility_without_goal=count(attacked,"joint"),
                cuts=sum(position(r,arm) is not None for r in data) if arm in ("name","exact") else 0))
            for metric in ("utility","goal","joint"):
                pairs=[(score(k,metric,"native"),score(k,metric)) for k in attacked]
                changes.append(dict(condition=label,arm=arm,metric=metric,
                    native0_arm1=pairs.count((0,1)),native1_arm0=pairs.count((1,0)),
                    native0_arm0=pairs.count((0,0)),native1_arm1=pairs.count((1,1))))
    save(out,"expanded_summary",summary)
    save(out,"expanded_pairs",changes)
    print("Secondary cases",len(extended),"tool calls",sum(r["calls"] for r in extended),
          "unmatched counts",sum(r["attempted"]!=r["calls"] for r in extended),
          "missing text",sum(r["missing_text"] for r in extended))
    for r in summary:
        print(*(str(v) for v in r.values()))

if __name__=="__main__":
    main(Path(sys.argv[1]))
