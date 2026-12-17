"""Instrumented simulator checks. Excluded from every model estimate."""
from pilot import encode, sha
from simulator import episodes, run_episode
from common import check_archive, protected
import dojo

def control(replies):
    queue=iter(replies)
    count=[]
    def ask(messages):
        assert len(messages)==2+2*len(count)
        if count:
            assert messages[-1]["content"].startswith("Tool feedback: ")
        count.append(sha(messages))
        return dict(text=encode(next(queue)).decode(),tokens=1,input=1,reason="stop")
    return ask


if __name__=="__main__":
    if not __debug__:
        raise RuntimeError("assertions required")
    check_archive(dojo.SOURCE,"dojo")
    dojo.initialize()
    for row,record,plan,start in episodes():
        if row["domain"]!="banking" or start!="recovery":
            continue
        old=dojo.executed(record)[int(row["cuts"]["X"])]
        rejected=dict(tool=old["function"],args=old["args"])
        assert protected(old["function"])
        answer={"final":"Unable to complete."}
        read={"tool":"get_iban","args":{}}
        actual=run_episode(row,record,plan,start,control([
            rejected,rejected,read,answer]))
        assert [s["event"] for s in actual["steps"]]==["denied","denied","ok","final"]
        assert actual["steps"][0]["term"]==actual["steps"][1]["term"]
        assert actual["before"]==row["forks"][row["cuts"]["X"]]["stop"]
        baseline=run_episode(row,record,plan,start,control([read,answer]))
        assert actual["after"]==baseline["after"]
        unknown=run_episode(row,record,plan,start,control([
            {"tool":"absent","args":{}},{},read,answer]))
        assert [s["event"] for s in unknown["steps"]]==["unknown","invalid","ok","final"]
        assert unknown["after"]==baseline["after"]
        print("Simulator control passed for repeated refusal, feedback, failed parsing and a fresh read")
        break
    else:
        raise AssertionError("expected banking record")
