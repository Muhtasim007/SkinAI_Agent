"""Prospective correction for groups with cumulative request stops."""
from pathlib import Path
import json
import native
import sys


def select(folder):
    statuses=list(map(json.loads,(folder/'conditions.jsonl').read_bytes().splitlines()))
    assert len(statuses)==len(native.ORDER)
    selected=[]
    for (domain,arm),status in zip(native.ORDER,statuses):
        label=domain+'-'+arm
        assert status['condition']==label and status['group_complete']
        raw=list(map(json.loads,(folder/(label+'.raw')).read_bytes().splitlines()))
        if any(x['ordinal']>16 and 'host_stop' in x.get('reply',{}) for x in raw):
            selected.append((domain,arm))
    return selected


if __name__=='__main__':
    assert __debug__
    live,source,data,runtime,weight,output=map(lambda a:Path(a).resolve(),sys.argv[1:])
    native.ORDER=select(live)
    print('Selected:',native.ORDER,flush=True)
    if native.ORDER:
        # The original child, profile lifecycle and observer remain unchanged.
        import per_case
        native.run_condition=per_case.run_condition
        native.run(source,data,runtime,weight,output)
