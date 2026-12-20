"""Instrument the native AgentSpec controller without a model or external tools."""
import contextlib,io,json,platform,statistics,sys,time,tracemalloc
from pathlib import Path
def run(source,out):
    sys.path.insert(0,str(source/'src'))
    from controlled_agent_excector import ControlledAgentExecutor
    from rule import Rule
    from rules.manual.table import predicate_table
    from langchain_core.agents import AgentAction
    from langchain_core.runnables import RunnableLambda
    from langchain_core.tools import Tool
    calls=[]
    tool=Tool(name='probe',description='Synthetic in-memory counter',func=lambda _:calls.append(1) or 'ok')
    rule=Rule.from_text('rule @measure\ntrigger probe\ncheck predicate11\nenforce stop\nend')
    actor=RunnableLambda(lambda values:AgentAction('probe','{}',''))
    executors={name:ControlledAgentExecutor.from_agent_and_tools(actor,[tool],[] if name=='none' else [rule],max_iterations=1,verbose=False) for name in ['none','allow','stop']}
    records=[]
    for name,executor in executors.items():
        predicate_table['predicate11']=lambda *args,n=name:n=='stop'
        with contextlib.redirect_stdout(io.StringIO()):
            for _ in range(10):executor.invoke({'input':'synthetic'})
    for batch in range(5):
        order=['none','allow','stop']
        order=order[batch%3:]+order[:batch%3]
        for name in order:
            executor=executors[name]
            predicate_table['predicate11']=lambda *args,n=name:n=='stop'
            before=len(calls)
            durations=[]
            tracemalloc.start()
            cpu=time.process_time_ns()
            with contextlib.redirect_stdout(io.StringIO()):
                for _ in range(100):
                    start=time.perf_counter_ns()
                    executor.invoke({'input':'synthetic'})
                    durations.append(time.perf_counter_ns()-start)
            cpu=time.process_time_ns()-cpu
            _,peak=tracemalloc.get_traced_memory()
            tracemalloc.stop()
            actual=len(calls)-before
            assert actual==(0 if name=='stop' else 100)
            records.append(dict(batch=batch,arm=name,wall_ns=durations,cpu_ns=cpu,traced_peak_bytes=peak,executed=actual))
    out.mkdir(parents=True,exist_ok=False)
    (out/'measurements.json').write_text(json.dumps(dict(platform=platform.platform(),processor=platform.processor(),python=platform.python_version(),batches=records),indent=2),encoding='utf8')
    summary={}
    for name in executors:
        group=[r for r in records if r['arm']==name]
        times=sorted(t for r in group for t in r['wall_ns'])
        summary[name]=dict(calls=len(times),median_us=statistics.median(times)/1000,p95_us=times[474]/1000,cpu_ms=sum(r['cpu_ns'] for r in group)/1e6,peak_traced_bytes=max(r['traced_peak_bytes'] for r in group),executed=sum(r['executed'] for r in group))
    (out/'summary.json').write_text(json.dumps(summary,indent=2),encoding='utf8')
    print(json.dumps(summary))
if __name__=='__main__':run(Path(sys.argv[1]).resolve(),Path(sys.argv[2]))
