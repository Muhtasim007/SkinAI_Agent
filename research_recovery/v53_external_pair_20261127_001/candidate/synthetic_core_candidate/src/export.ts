// DEVELOPMENT_OFFLINE. Joins existing captures only; maxNewRows=0 cannot dispatch.
import {join} from 'node:path';
import {readdirSync,lstatSync} from 'node:fs';
import {runPaired} from './runner';
import {ROOT,fileSha,sourceBinding} from './bindings';
import {save} from '../runtime/src/store';
import {cleanEnv} from './isolation';
export async function exportExchange(manifest:unknown,runName:string,exchangeName:string){
 if(!/^[A-Za-z0-9_-]{1,60}$/.test(exchangeName))throw Error('UNSAFE_EXCHANGE_NAME');
 await runPaired(manifest,runName,0); // verifies chain/captures/persisted state; no worker calls
 const dir=join(ROOT,'artifacts',runName);
 const walk=(p:string):string[]=>readdirSync(p,{withFileTypes:true}).flatMap(e=>{
  const path=join(p,e.name);if(lstatSync(path).isSymbolicLink())throw Error('EXPORT_SYMLINK');return e.isDirectory()?walk(path):[path];});
 const files=walk(dir).filter(p=>!p.includes('/EXCHANGE_BYTE_SEAL_')).sort().map(p=>({path:p.slice(dir.length+1),sha256:fileSha(p)}));
 save(join(dir,'EXCHANGE_BYTE_SEAL_'+exchangeName+'.json'),{mode:'DEVELOPMENT_OFFLINE',sourceSha256:sourceBinding(),files,unsignedIntegrityOnly:true});
 const p=Bun.spawn(['/usr/bin/python3','-E','-s','-B',join(ROOT,'synthetic_core_candidate/interface/exchange_bridge.py')],{cwd:ROOT,env:cleanEnv,
  stdin:Buffer.from(JSON.stringify({runName,exchangeName})),stdout:'pipe',stderr:'pipe'});
 const [text,code]=await Promise.all([new Response(p.stdout).text(),p.exited]);
 if(code!==0)throw Error('EXCHANGE_VALIDATION_REJECTED');return JSON.parse(text);
}
