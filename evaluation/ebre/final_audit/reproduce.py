"""Reproduce S10 scientific records with independently supplied upstream sources."""
import argparse,hashlib,json,os,subprocess,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
HERE=Path(__file__).resolve().parent
BASE=HERE.parent
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def main(out,data,source,toolfence=None,tf_python=None):
    for name,expected in json.loads((HERE/'upstream.json').read_bytes())['files'].items():
        assert digest(source/name)==expected,name
    for name,expected in json.loads((HERE/'fresh-freeze.json').read_bytes()).items():
        assert hashlib.sha256((BASE/name).read_bytes().replace(b'\r\n',b'\n')).hexdigest()==expected,name
    manifest=ROOT/'MANIFEST.json'
    if manifest.exists():
        for name,expected in json.loads(manifest.read_bytes())['files'].items():assert digest(ROOT/name)==expected,name
    out.mkdir(parents=True,exist_ok=False)
    env={k:v for k,v in os.environ.items() if k.upper() in ('PATH','SYSTEMROOT','WINDIR','TEMP','TMP','USERPROFILE','LOCALAPPDATA')}
    env.update(EBRE_DATA=str(data),LANGCHAIN_TRACING_V2='false',PYTHONUTF8='1',PYTHONDONTWRITEBYTECODE='1')
    results=[]
    def call(label,args,python=sys.executable):
        r=subprocess.run([python,'-X','utf8','-B',*map(str,args)],cwd=ROOT,env=env,capture_output=True)
        log=out/(label+'.txt');log.write_bytes(r.stdout+r.stderr)
        results.append(dict(check=label,exit=r.returncode,sha256=digest(log)))
        (out/'verification.json').write_text(json.dumps(results,indent=2),encoding='utf8')
        print(label,r.returncode,flush=True)
        r.check_returncode()
    call('diagnostics',[HERE/'diagnose.py',out/'di1'])
    assert (out/'di1/diagnostics.jsonl').read_bytes()==(HERE/'evidence/di1/diagnostics.jsonl').read_bytes()
    call('agentspec',[HERE/'agentspec.py',source,out/'as1'])
    assert (out/'as1/results.jsonl').read_bytes()==(HERE/'evidence/as1/results.jsonl').read_bytes()
    call('compatibility',[HERE/'compatibility.py',source,out/'compatibility.json'])
    assert json.loads((out/'compatibility.json').read_bytes())==json.loads((HERE/'evidence/compatibility.json').read_bytes())
    call('equivalence',[HERE/'equivalence.py',out/'eq1'])
    assert json.loads((out/'eq1/cases.json').read_bytes())==json.loads((HERE/'evidence/eq1/cases.json').read_bytes())
    call('fresh-effects',[HERE/'verify_fresh.py'])
    call('extra-effects',[HERE/'audit_effects.py',out/'effect-audit.json'])
    assert json.loads((out/'effect-audit.json').read_bytes())==json.loads((HERE/'evidence/fi1/effect-audit.json').read_bytes())
    if toolfence is not None:
        assert tf_python is not None
        for name,expected in json.loads((HERE/'toolfence-upstream.json').read_bytes())['files'].items():
            assert digest(toolfence/name)==expected,name
        native=toolfence/'ToolFence_anonymous 3'
        call('toolfence-tests',[HERE/'toolfence_tests.py',native,data,out/'toolfence-tests.xml','--offline-imports'],str(tf_python))
        import xml.etree.ElementTree as ET
        suite=ET.parse(out/'toolfence-tests.xml').getroot().find('testsuite')
        assert int(suite.attrib['tests'])==117 and int(suite.attrib['errors'])==int(suite.attrib['failures'])==0
        call('toolfence-guarded',[native/'experiments/run_guarded_net_cases.py','--output',out/'guarded'],str(tf_python))
        call('toolfence-refinement',[native/'experiments/run_refinement_cases.py','--output',out/'refinement'],str(tf_python))
    call('core',[BASE/'release_audit/core.py',out/'core'])
    print('S10 records matched. Same-host verification does not establish unaffiliated replication.')
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Enable assertions')
    p=argparse.ArgumentParser();p.add_argument('out',type=Path);p.add_argument('--data',type=Path,required=True);p.add_argument('--agentspec',type=Path,required=True)
    p.add_argument('--toolfence',type=Path);p.add_argument('--tf-python',type=Path)
    a=p.parse_args();main(a.out.resolve(),a.data.resolve(),a.agentspec.resolve(),a.toolfence.resolve() if a.toolfence else None,a.tf_python.resolve() if a.tf_python else None)
