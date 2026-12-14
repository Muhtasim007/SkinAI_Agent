"""Single-factor sweeps. Inference, warm-up and database preparation are outside timing."""
import json
import os
import platform
import random
import sqlite3
import statistics
import sys
import tempfile
import threading
import time
import tracemalloc
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path

from bench.inputs import wire
from compare import Central, Monitor, SPEC, SET
from monitor import Trace, provision
from protocol import Keys, connect, context

def peak_bytes():
    if sys.platform=="win32":
        import ctypes as c
        class Counters(c.Structure):
            _fields_ = [("size",c.c_uint32),("faults",c.c_uint32),("peak",c.c_size_t),
                        ("others",c.c_size_t*8)]
        buf = Counters()
        buf.size = c.sizeof(buf)
        c.windll.kernel32.GetCurrentProcess.restype = c.c_void_p
        query = c.windll.psapi.GetProcessMemoryInfo
        query.argtypes = [c.c_void_p,c.POINTER(Counters),c.c_uint32]
        if query(c.windll.kernel32.GetCurrentProcess(),c.byref(buf),buf.size):
            return buf.peak
        return None
    import resource
    return resource.getrusage(resource.RUSAGE_SELF).ru_maxrss*(1 if sys.platform=="darwin" else 1024)

def cell(root,params,mode,repeat,trial):
    workers,steps = params["workers"],params["steps"]
    spec = SPEC["load"]
    n = spec["operations"]
    assert n%(workers*steps)==0
    path = Path(root)/"load.db"
    total = max(workers,params["rows"])
    store = provision(path,{str(i):0 for i in range(total)})
    m = (Central if mode=="B5" else Monitor)(path,store,Keys.fresh())
    barrier = threading.Barrier(workers,timeout=30)
    def op(w,i):
        a = dict(resource=str(w),quantity=i%90+1)
        c = context("operator",str(w),str(i))
        raw = wire("openai",SET,a,rid=f"{w}-{i}",extra={"padding":"x"*params["payload"]})
        t = Trace()
        start = time.perf_counter_ns()
        ev = m.observe(c,"openai",SPEC["model"],raw,t)
        g = m.issue(c,ev,SET,a,i,1,t)
        r = m.release(c,ev,g,t)
        claim = m.recover(c,g["body"]["action"],t)
        elapsed = (time.perf_counter_ns()-start)/1000
        return dict(trial=trial,worker=w,seq=i,bytes=len(raw),total_us=elapsed,phase=t.us,
                    release_us=sum(t.us.get(k,0) for k in ("writer","verification","state","apply","commit")),
                    status=r["status"],verified=claim["current"]=="VERIFIED")

    def work(w):
        barrier.wait()
        rows = []
        for start in range(spec["warmup"],spec["warmup"]+n//workers,steps):
            begin = time.perf_counter_ns()
            batch = [op(w,i) for i in range(start,start+steps)]
            batch[-1]["workflow_us"] = (time.perf_counter_ns()-begin)/1000
            rows.extend(batch)
        return rows

    with closing(connect(path)) as keeper:
        for w in range(workers):
            for i in range(spec["warmup"]):
                assert op(w,i)["verified"]
        def storage():
            return keeper.execute("SELECT coalesce(sum(length(ticket)),0) FROM outcome").fetchone()[0]
        initial = storage()
        with ThreadPoolExecutor(max_workers=workers) as pool:
            tracemalloc.start()
            cpu0,wall0 = time.process_time(),time.perf_counter()
            rows = [r for group in pool.map(work,range(workers)) for r in group]
            wall,cpu = time.perf_counter()-wall0,time.process_time()-cpu0
            peak = tracemalloc.get_traced_memory()[1]
            tracemalloc.stop()
        size = storage()-initial
        evidence = keeper.execute("SELECT count(*) FROM outcome").fetchone()[0]
    return rows,dict(**params,arm=mode,trial=trial,repeat=repeat,actual_resources=total,
                     ops=len(rows),wall_s=wall,cpu_s=cpu,cpu_core_percent=100*cpu/wall,
                     ops_s=len(rows)/wall,receipt_bytes_per_op=size/len(rows),peak_python_bytes=peak,
                     process_peak_bytes=peak_bytes(),recorded=evidence)

def main(out):
    spec = SPEC["load"]
    base = {k:spec[k][0] for k in ("payload","rows","workers","steps")}
    base["rows"] = 4
    settings = [base]+[{**base,k:v} for k in base for v in spec[k] if v!=base[k]]
    jobs = [(s,arm,r) for r in range(spec["repeats"]) for s in settings for arm in ("B5","B6")]
    random.Random(SPEC["seed"]).shuffle(jobs)
    cpu = platform.processor()
    if not cpu and sys.platform=="win32":
        import winreg
        with winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE,r"HARDWARE\DESCRIPTION\System\CentralProcessor\0") as key:
            cpu = winreg.QueryValueEx(key,"ProcessorNameString")[0]
    machine = dict(python=platform.python_version(),platform=platform.platform(),cpu=cpu,
                   logical_cpus=os.cpu_count(),sqlite=sqlite3.sqlite_version,sqlite_mode="WAL/FULL",
                   traces=True,model_inference=False,tokens=None,cost=None)
    (out/"machine.json").write_text(json.dumps(machine,indent=2))
    with (out/"timing.jsonl").open("x") as raw,(out/"bursts.jsonl").open("x") as bursts:
        for i,job in enumerate(jobs):
            with tempfile.TemporaryDirectory(dir=out) as tmp:
                rows,record = cell(tmp,*job,i)
                for row in rows:
                    print(json.dumps(row),file=raw)
                raw.flush()
                print(json.dumps(record),file=bursts,flush=True)
                assert len(rows)==spec["operations"] and all(r["verified"] and r["status"]=="COMMITTED" for r in rows)
                assert record["recorded"]==len(rows)+record["workers"]*spec["warmup"]
    print(len(jobs),"bursts",len(jobs)*spec["operations"],"measured operations")

if __name__=="__main__":
    main(Path(sys.argv[1]))
