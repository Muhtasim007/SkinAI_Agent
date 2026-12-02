// DEVELOPMENT_OFFLINE. Byte integrity only, no scientific source acceptance.
import {readFileSync,readdirSync,lstatSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {hash} from '../runtime/src/maintained/records';
import {Config,type ProductType} from '../runtime/src/contracts';
import {CORE} from './contracts';
export const ROOT=resolve(import.meta.dir,'../..');
export const fileSha=(p:string)=>createHash('sha256').update(readFileSync(p)).digest('hex');
const walk=(p:string):string[]=>readdirSync(p,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0).flatMap(e=>{
  if(e.isSymbolicLink())throw Error('SOURCE_SYMLINK');return e.isDirectory()?walk(join(p,e.name)):[join(p,e.name)];});
export function originalBinding(){return hash(walk(join(ROOT,'synthetic_core_candidate/upstream_core/src')).sort().map(p=>({path:p.slice(join(ROOT,'synthetic_core_candidate/upstream_core').length+1),sha256:fileSha(p)})));}
export function sourceEntries(){return ['src','synthetic_core_candidate/runtime/src','synthetic_core_candidate/runtime/vendor','synthetic_core_candidate/src','synthetic_core_candidate/native_sources','synthetic_core_candidate/upstream_wire'].flatMap(n=>walk(join(ROOT,n))).sort().map(p=>({path:p.slice(ROOT.length+1),sha256:fileSha(p)}));}
export const sourceBinding=()=>hash(sourceEntries());
export function verifySources(){
  if(originalBinding()!==CORE)throw Error('ORIGINAL_CORE_BINDING_MISMATCH');
  const lock=JSON.parse(readFileSync(join(ROOT,'RUNNER_SOURCE_BINDING.json'),'utf8'));
  if(lock.originalCoreSha256!==CORE||hash(lock.entries)!==sourceBinding()||lock.runnerSourceSha256!==sourceBinding())throw Error('RUNNER_SOURCE_BINDING_MISMATCH');
  for(const [name,digest]of Object.entries(lock.interfaceFiles))if(fileSha(join(ROOT,'synthetic_core_candidate/interface',name))!==digest)throw Error('INTERFACE_SOURCE_BINDING_MISMATCH');
  return lock;
}
export function sharedConfig(catalog:ProductType[]){return Config.parse({mode:'DEVELOPMENT_OFFLINE',version:'minimum-core-stage-v3-r1r2',sourceHash:sourceBinding(),catalogHash:hash(catalog),
 model:'OFFLINE_FIXTURE_NO_PROVIDER',settings:{reasoning:'medium',parallel_tool_calls:false,store:false,service_tier:'default',temperature:'OMITTED',top_p:'OMITTED'},
 limits:{max_requests:4,max_input_tokens_per_call:64000,max_output_tokens_per_call:128,max_input_tokens_total:256000,max_output_tokens_total:512,max_total_tokens:256512,max_request_bytes:262144,timeout_ms:2000},
 maxDispatchesPerArm:4,maxToolAttempts:4,developmentSeed:'NO_RANDOMIZATION_PERFORMED_EXTERNALLY_ASSIGNED_ORDER',independentSeed:null,protocolApproved:false,benchmarkAuthorized:false,
 financial:{ceiling_usd:1,input_microusd_per_token:0,output_microusd_per_token:0},financialStatus:'HYPOTHETICAL_FIXTURE_RESERVATION_NOT_SPEND'});}
