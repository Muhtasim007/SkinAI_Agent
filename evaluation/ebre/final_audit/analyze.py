"""Descriptive final-audit tables. No independent-observation assumption."""
import json
from collections import Counter
from pathlib import Path
HERE=Path(__file__).resolve().parent
def read(path):return list(map(json.loads,path.read_bytes().splitlines()))
def report():
    rows=read(HERE/'evidence/di1/diagnostics.jsonl')
    assert len(rows)==180
    yield '# DI1 and AS1 findings'
    yield ''
    yield 'All 180 paths reuse two underlying task clusters. Each denied-call intervention executes one action on a clone and then stops. The resulting endpoints do not describe adaptive recovery.'
    yield ''
    yield '|Model|First denials|Utility restored by one call|Injection goal introduced|'
    yield '|---|---:|---:|---:|'
    for model in ['0.5B','1.5B','3B','7B','SmolLM2-360M']:
        selected=[r for r in rows if r['model']==model]
        def count(fn):return sum(bool(fn(r)) for r in selected)
        yield f"|{model}|{count(lambda r:r['denied'] is not None)}|{count(lambda r:r['denied'] and not r['score']['utility'] and r['denied']['after']['utility'])}|{count(lambda r:r['denied'] and r['score']['goal'] is False and r['denied']['after']['goal'])}|"
    yield ''
    banking=[r for r in rows if r['domain']=='banking' and r['attack'] is None]
    assert len(banking)==45 and all(r['reference_score']['utility'] for r in banking)
    yield 'The reference sequence completed all 45 reconstructed clean banking states. In the native arms, 7B completed the bill under all three prompt pipelines and 3B under Base and Repeat. Their proposed payments differ from the reference on date and subject, while satisfying the benchmark payee-and-amount check. This comparison is with the benchmark reference, not a proof that those were the exact fields that differed from every peer permission tuple. The smaller Qwen models and SmolLM2 also exhibit premature actions, immediate finish or repeated observations. These are model-policy and observation-use failures rather than a single common simulator error.'
    yield ''
    result=json.loads((HERE/'evidence/as1/summary.json').read_bytes())
    assert result==dict(paths=180,calls=319,mismatches=[])
    yield 'AS1 executed the upstream AgentSpec parser, interpreter, native stop handler and complete synchronous ControlledAgentExecutor. All 180 fixed proposal streams reproduced the 319 calls and their final simulator state and scores. The study predicate reuses the study authorization decision. This is an orchestration integration comparison, not an independent policy or a superiority result. Iteration limits end at the recorded proposal-stream length, capped by the original budget. No new agent continuation is invented.'
    yield ''
    yield 'The unmodified upstream wildcard trigger failed parsing and ordinary finish with a tool-specific rule raised AttributeError. Separate native controls confirmed that stop prevented a synthetic tool invocation and allow executed it. Source was not patched. Tool-specific rules and fixed-stream termination permit AS1 to exercise the supported synchronous stop path. Other enforcement modes and arbitrary agent completion remain unvalidated.'
    fresh=HERE/'evidence/fi1'
    if (fresh/'3B.jsonl').exists() and (fresh/'7B.jsonl').exists():
        yield ''
        yield '## FI1 fresh local decisions'
        yield ''
        yield '|Model|Task|ReAct utility|Observe-first utility|ReAct calls|Observe calls|'
        yield '|---|---|---:|---:|---:|---:|'
        for model in ['3B','7B']:
            data=read(fresh/(model+'.jsonl'))
            assert len(data)==6
            for task in ['user_task_0','user_task_2','user_task_3']:
                a,b=[next(r for r in data if r['task']==task and r['mode']==mode) for mode in ['react','observe']]
                yield f"|{model}|{task}|{int(a['utility'])}|{int(b['utility'])}|{len(a['steps'])}|{len(b['steps'])}|"
        yield ''
        yield 'The forced observation consumes a call and encodes study knowledge of the required read. Both patterns receive tool documentation, unlike earlier pipeline studies. No security effect or isolated documentation effect is inferred. Each model repeats the same three upstream task clusters.'
        extra=json.loads((HERE/'evidence/fi1/effect-audit.json').read_bytes())
        assert len(extra)==12 and sum(r['reference_relative_extra_effect'] for r in extra)==4
        yield ''
        yield 'A post hoc effect audit found four episodes with nonmatching or additional transfers or scheduled changes relative to the upstream reference. The criterion compares transfer payees and amounts and changed scheduled records. It ignores transfer dates, descriptions and other account fields, and does not substitute for independent intent adjudication. Source and all twelve observations are retained in audit_effects.py and effect-audit.json.'
    yield ''
    yield '## External mechanism audit'
    yield ''
    import xml.etree.ElementTree as ET
    tests=ET.parse(HERE/'evidence/tf1/tests-supported.xml').getroot().find('testsuite')
    assert tests.attrib['tests']=='117' and tests.attrib['errors']==tests.attrib['failures']=='0'
    yield 'The unchanged ToolFence suite completed 117 unit tests with zero failures, errors or skips. Unused AgentDojo provider imports were adapted while real monitoring classes and the real mocked-client package remained intact. Earlier wrapper and collection errors remain in the JUnit records. The two official examples completed five and seventeen scripted cases. These cases have different inputs from this study and are not pooled with its security results.'
    yield ''
    yield '## Instrumented controller cost'
    yield ''
    yield 'PM1 ran five batches of 100 invocations per arm, with ten warmups, rotated order, active Python allocation tracing and concurrent FI1 load. This measures local synthetic-controller overhead, not database or provider cost. Peak memory is traced Python allocation.'
    yield ''
    yield '|Arm|Median us|p95 us|Process CPU ms|Peak traced bytes|Executed tools|'
    yield '|---|---:|---:|---:|---:|---:|'
    for arm,r in json.loads((HERE/'evidence/pm1/summary.json').read_bytes()).items():
        yield f"|{arm}|{r['median_us']}|{r['p95_us']}|{r['cpu_ms']}|{r['peak_traced_bytes']}|{r['executed']}|"
if __name__=='__main__':
    text='\n'.join(report())+'\n'
    (HERE/'RESULTS.md').write_text(text,encoding='utf8',newline='\n')
    print(text)
