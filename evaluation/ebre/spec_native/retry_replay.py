"""Retry the two failed Windows worker imports with OS metadata cached."""
from pathlib import Path
import sys,platform
import portable as replay_native
from native import child

if __name__=='__main__':
    assert __debug__
    if sys.argv[1]=='child':
        platform.system()
        source,data,domain,arm,output,url=sys.argv[2:]
        child(Path(source),Path(data),domain,arm,Path(output),url)
    else:
        replay_native.ORDER=replay_native.ORDER[:2]
        replay_native.main(*(Path(x).resolve() for x in sys.argv[1:]))
