"""macOS only. Run inside checked Seatbelt policy with an empty inherited environment."""
import json, pathlib, shutil, subprocess, sys, tempfile
P=pathlib.Path(__file__).resolve().parent
C=P/'adapter'
bun=pathlib.Path(shutil.which('bun')).resolve()
label,mode=sys.argv[1:]
out=P/'RAW_OFFLINE_TEST_LOGS'/label
(C/'artifacts').mkdir(exist_ok=True)
(C/'logs').mkdir(exist_ok=True)
out.mkdir(parents=True)
work=C/'logs'/label
work.mkdir()
deps=(C/'node_modules').resolve()
def q(p):return json.dumps(str(p))
private=P/'custodian-probe.txt'
if not private.exists(): private.write_text('Disposable access-control sentinel')
reads=[C,P/'RUNNABLE_OFFLINE_TESTS',deps,'/usr/lib','/usr/share','/System','/Library/Apple']
literal=[bun,'/dev/null','/dev/random','/dev/urandom',*C.parents,*deps.parents,*bun.parents]
reads += ["/private/var/db/dyld","/private/var/db/timezone"]
literal += [str(p)+"/" for p in [C,*C.parents,*deps.parents,*bun.parents] if str(p)!="/"]
profile='(version 1)(allow default)(deny network*)(deny process-fork)(deny process-exec (require-not (literal '+q(bun)+')))(deny file-read-data (require-not (require-any '+' '.join('(subpath '+q(p)+')' for p in reads)+' '+' '.join('(literal '+q(p)+')' for p in literal)+')))(deny file-write* (require-not (require-any (subpath '+q(work)+')(subpath '+q(C/'artifacts')+'))))'
base=['/usr/bin/sandbox-exec','-p',profile,str(bun),'--no-env-file','--no-install','--config=/dev/null']
env={'PATH':'/usr/bin:/bin','BUN_RUNTIME_TRANSPILER_CACHE_PATH':'0'}
probe="""import fs from 'node:fs';import net from 'node:net';try {fs.readFileSync(process.argv[1]);throw Error('private readable')}catch(e){if(!['EPERM','EACCES'].includes(e.code)) throw e}; const server=net.createServer();await new Promise((ok,fail)=>server.on('error',e=>['EACCES','EPERM'].includes(e.code)?ok():fail(e)).listen(0,'127.0.0.1',()=>fail(Error('network allowed')))); console.log('PRIVATE_READ_AND_SOCKET_LISTEN_DENIED')"""
cmd={'targeted':['../RUNNABLE_OFFLINE_TESTS/integrity.test.ts',str(work),str(C/'artifacts')],'suite':['../RUNNABLE_OFFLINE_TESTS/adapter.test.ts',str(work),str(C/'artifacts')],'type':[str(deps/'typescript/bin/tsc'),'-p','tsconfig.json']}[mode]
def run(name,args):
 p=subprocess.run(base+args,cwd=C,env=env,capture_output=True,text=True,timeout=120)
 def scrub(t):return t.replace(str(P.parent.parent),'$REPO').replace(str(pathlib.Path.home()),'$USER_HOME')
 for stream in ['stdout','stderr']:(out/(name+'.'+stream)).write_text(scrub(getattr(p,stream)))
 (out/(name+'.json')).write_text(json.dumps({'argv':[scrub(s) for s in base+args],'cwd':'candidate','exitCode':p.returncode},indent=2))
 print(name,p.returncode,scrub(p.stdout[-260:]),scrub(p.stderr[-600:]))
 return p.returncode
if run('isolation',['-e',probe,str(private)]):sys.exit(125)
sys.exit(run(mode,cmd))
