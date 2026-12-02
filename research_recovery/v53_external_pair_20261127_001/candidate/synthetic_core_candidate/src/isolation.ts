// DEVELOPMENT_OFFLINE. macOS sandbox is REQUIRED; never fall back unsandboxed.
import {existsSync,realpathSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {ROOT} from './bindings';
export const BUN=process.execPath;
export const DEPENDENCIES=realpathSync(join(ROOT,'node_modules'));
const q=(s:string)=>JSON.stringify(s);
export function profile(stateDir:string){
 if(!existsSync('/usr/bin/sandbox-exec')||!existsSync(BUN)||!existsSync(DEPENDENCIES))throw Error('ISOLATION_RUNTIME_UNAVAILABLE_NO_FALLBACK');
 if(!stateDir.startsWith(join(ROOT,'artifacts')+'/'))throw Error('STATE_ROOT_DENIED');
 const sub=[join(ROOT,'synthetic_core_candidate/src'),join(ROOT,'synthetic_core_candidate/interface'),join(ROOT,'synthetic_core_candidate/runtime/src'),join(ROOT,'synthetic_core_candidate/runtime/vendor'),join(ROOT,'synthetic_core_candidate/upstream_core/src'),join(ROOT,'synthetic_core_candidate/native_sources'),join(ROOT,'synthetic_core_candidate/upstream_wire'),
  '/System','/usr/lib','/usr/share','/Library/Apple','/private/var/db/dyld','/private/var/db/timezone',stateDir];
 // Bun inspects ancestor directory entries during startup. Allow the directory
 // itself, never its descendant files. Evaluator file contents stay denied.
 const ancestors=ROOT.split('/').map((_,i,a)=>a.slice(0,i+1).join('/')||'/').flatMap(p=>[p,p.endsWith('/')?p:p+'/']);
 const files=[BUN,join(ROOT,'RUNNER_SOURCE_BINDING.json'),join(ROOT,'tsconfig.json'),'/dev/null','/dev/urandom','/dev/random',...ancestors];
 return `(version 1) (allow default) (deny network*)
 (deny process-fork) (deny process-exec (require-not (literal ${q(BUN)})))
 (deny file-read-data (require-not (require-any ${sub.map(p=>`(subpath ${q(p)})`).join(' ')} ${files.map(p=>`(literal ${q(p)})`).join(' ')})))
 (deny file-write* (require-not (subpath ${q(stateDir)})))`;
}
export function workerCommand(stateDir:string,entry=join(ROOT,'synthetic_core_candidate/src/worker.ts')){
 return ['/usr/bin/sandbox-exec','-p',profile(stateDir),BUN,'--no-env-file','--no-install','--config=/dev/null',entry];
}
export const cleanEnv={PATH:'/usr/bin:/bin',BUN_RUNTIME_TRANSPILER_CACHE_PATH:'0'};
