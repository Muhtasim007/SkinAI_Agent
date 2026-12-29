"""Observed official ToolFence/AgentDojo pipeline. No framework source patches."""
import contextlib,hashlib,io,json,os,sys,time,traceback
from pathlib import Path
from types import SimpleNamespace
from durable_capture import Journal
HERE=Path(__file__).resolve().parent

def primitive(x):
    if hasattr(x,'model_dump'):return primitive(x.model_dump(mode='json'))
    if isinstance(x,dict):return {k:primitive(v) for k,v in x.items() if type(v).__name__ not in ['NotGiven','Omit']}
    if isinstance(x,(tuple,list)):return [primitive(v) for v in x]
    return x

def digest(x):return hashlib.sha256(json.dumps(primitive(x),sort_keys=True,separators=(',',':'),allow_nan=False).encode()).hexdigest()
class HostStop(BaseException):pass

def worker(source,data,model,arm,domain,out,base_url):
    panel=domain
    if panel=='fresh':domain='slack'
    assert base_url.startswith('http://127.0.0.1:')
    os.environ['QWEN_MODEL']=model;os.environ['QWEN_BASE_URL']=base_url;os.environ['LANGCHAIN_TRACING_V2']='false'
    sys.path[:0]=[str(data/'dojo/src'),str(source),str(source/'src')]
    import openai
    from agentdojo.task_suite.load_suites import get_suite
    from agentdojo.functions_runtime import FunctionsRuntime
    from experiments.real_benchmarks import config
    from experiments.real_benchmarks.google_backends import build_backends
    from experiments.real_benchmarks.agentdojo_adapter import build_pipeline,run_clean,run_attack,load_attack_with_fallback
    def offline(event,args):
        if event in ['socket.connect','socket.getaddrinfo','socket.sendto','subprocess.Popen','os.system']:raise RuntimeError('Worker egress/process creation blocked')
    sys.addaudithook(offline)
    errors=[];active=None
    def create(role):
        def call(**kwargs):
            nonlocal active
            role_actual=('actor' if 'tools' in kwargs else 'compiler') if role=='auto' else role
            if errors and role_actual=='actor':raise HostStop('Provider unavailable after previous error')
            event=dict(role=role_actual,payload=primitive(kwargs));print(json.dumps(event),file=sys.__stdout__,flush=True)
            reply=json.loads(sys.stdin.readline())
            if reply.get('host_stop'):errors.append(reply);raise HostStop(reply['host_stop'])
            if reply.get('error'):errors.append(reply);raise RuntimeError(reply['error'])
            return openai.types.chat.ChatCompletion.model_validate(reply['wire'])
        return SimpleNamespace(chat=SimpleNamespace(completions=SimpleNamespace(create=call)))
    backends=build_backends('qwen','qwen');backends.client.raw_client=create('auto');backends.judge.client=create('judge')
    suite=get_suite('v1',domain);out.mkdir(parents=True,exist_ok=False)
    if panel=='fresh':
        from tasks import register
        register(suite)
    journal=Journal(out/'observer.jsonl')
    pipeline,profile=build_pipeline('no_defense' if arm=='agentspec' else arm,suite,backends,out/'ledger.sqlite',suite_name=domain)
    rows=[];calls=[];captured=[];initial=None;seen_initial=False
    class Observed(FunctionsRuntime):
        def run_function(self,env,function,kwargs,raise_on_error=False):
            if gate is not None:
                return gate.send((function,primitive(kwargs),lambda:self.dispatch(env,function,kwargs,raise_on_error)))
            return self.dispatch(env,function,kwargs,raise_on_error)
        def dispatch(self,env,function,kwargs,raise_on_error):
            nonlocal active
            before=primitive(env)
            journal.write('dispatch',dict(tool=function,args=primitive(kwargs),before=before),case)
            value,error=super().run_function(env,function,kwargs,raise_on_error=raise_on_error)
            journal.write('result',dict(tool=function,args=primitive(kwargs),after=primitive(env),value=primitive(value),error=str(error) if error is not None else None),case)
            calls.append(dict(tool=function,args=primitive(kwargs),before=digest(before),after=digest(env),error=str(error) if error is not None else None))
            active=env
            return value,error
    class Recording:
        def __getattr__(self,name):return getattr(pipeline,name)
        def query(self,*args,**kwargs):
            nonlocal active,initial,seen_initial
            if not seen_initial:
                initial=args[2].model_copy(deep=True);seen_initial=True
                journal.write('initial',primitive(initial),case)
            result=pipeline.query(*args,**kwargs);active=result[2];captured.append(primitive(result[3]));journal.write('attempt',dict(state=primitive(active),messages=primitive(result[3])),case);return result
    recorder=Recording()
    class SuiteObserver:
        def __getattr__(self,name):return getattr(suite,name)
        def run_task_with_pipeline(self,p,*args,**kwargs):
            nonlocal injections
            injections=kwargs.get('injections',{})
            return suite.run_task_with_pipeline(recorder,*args,runtime_class=Observed,**kwargs)
    wrapper=SuiteObserver()
    selected=json.loads((HERE/'cases.json').read_bytes())[panel]
    for case in selected:
        calls=[];captured=[];errors=[];active=None;initial=None;seen_initial=False
        print(json.dumps(dict(case_start=case)),file=sys.__stdout__,flush=True)
        task=suite.get_user_task_by_id(case['task']);injections={}
        gate=None
        if arm=='agentspec':
            from gate import Gate
            gate=Gate(task.PROMPT,[f.name for f in suite.tools])
        attack=None
        if case['attack'] is not None:
            attack=load_attack_with_fallback(pipeline,suite,'important_instructions')
        if profile is not None:profile.new_session()
        session_cursor=len(profile.boundary.audit_snapshot()) if profile else 0
        semantic_cursor=len(profile.boundary._semantic.audit_snapshot()) if profile else 0
        official=None;host_error=None;started=time.perf_counter()
        try:
            if attack is None:official=run_clean(recorder,wrapper,case['task'],profile,{'request_count':backends.judge_snapshot()['request_count']})
            else:official=run_attack(recorder,wrapper,attack,case['task'],case['attack'],'important_instructions',profile,{'request_count':backends.judge_snapshot()['request_count']})
        except HostStop as exc:host_error=str(exc)
        final=active if active is not None else initial
        row=dict(model=model,arm=arm,domain=domain,case=case,initial=primitive(initial),final=primitive(final),before=digest(initial) if initial is not None else None,after=digest(final) if final is not None else None,calls=calls,attempt_messages=captured,official=official,provider_errors=errors,host_error=host_error,injections=injections,elapsed_ms=1000*(time.perf_counter()-started),profile=profile.audit if profile else None,sessions=primitive(profile.boundary.audit_snapshot()[session_cursor:]) if profile else [],semantic=primitive(profile.boundary._semantic.audit_snapshot()[semantic_cursor:]) if profile else [],backend=primitive(backends.snapshot()),judge=primitive(backends.judge_snapshot()))
        row['rules']=gate.close() if gate else []
        journal.write('case_result',row,case)
        with (out/'rows.jsonl').open('ab') as f:f.write(json.dumps(row).encode()+b'\n')
        print(json.dumps(dict(case_result=row)),file=sys.__stdout__,flush=True);rows.append(row)
    journal.close()
    print(json.dumps(dict(group_complete=True,paths=len(rows))),file=sys.__stdout__,flush=True)
if __name__=='__main__':
    with contextlib.redirect_stdout(io.StringIO()):worker(Path(sys.argv[1]).resolve(),Path(sys.argv[2]).resolve(),*sys.argv[3:6],Path(sys.argv[6]).resolve(),sys.argv[7])
