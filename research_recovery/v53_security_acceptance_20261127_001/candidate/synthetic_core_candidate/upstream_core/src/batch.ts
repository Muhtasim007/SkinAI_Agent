// DEVELOPMENT_OFFLINE. Resumable paired fixture schedule, cumulative reservations and immutable rows.
import {mkdirSync,readdirSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {MODE,Config,Batch,Catalog,type Conf,type BatchType,type RootType,type RowType,type ProductType} from './contracts';
import {hash,AppendRecords} from './maintained/records';
import {FullReservationMeter} from './maintained/accounting';
import {BASE,save,outputPath} from './store';
import {executeObservation,type Disable} from './engine';
import {evaluate,validateReference} from './evaluator';
export function sourceBinding(){const walk=(p:string):string[]=>readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(p,e.name)):[join(p,e.name)]);
 return hash(walk(import.meta.dir).sort().map(p=>({path:p.slice(resolve(import.meta.dir,'..').length+1),sha256:createHash('sha256').update(readFileSync(p)).digest('hex')})));}
export function config(catalog:ProductType[]):Conf{return Config.parse({mode:MODE,version:'minimum-core-stage-v3-r1r2',sourceHash:sourceBinding(),catalogHash:hash(Catalog.parse(catalog)),model:'OFFLINE_FIXTURE_NO_PROVIDER',settings:{reasoning:'medium',parallel_tool_calls:false,store:false,service_tier:'default',temperature:'OMITTED',top_p:'OMITTED'},
 limits:{max_requests:100,max_input_tokens_per_call:64000,max_output_tokens_per_call:256,max_input_tokens_total:6400000,max_output_tokens_total:25600,max_total_tokens:6425600,max_request_bytes:262144,timeout_ms:1000},maxDispatchesPerArm:6,maxToolAttempts:6,developmentSeed:'ENGINEERING_ONLY_NOT_INDEPENDENT',independentSeed:null,protocolApproved:false,benchmarkAuthorized:false,
 financial:{ceiling_usd:30,input_microusd_per_token:4,output_microusd_per_token:20},financialStatus:'HYPOTHETICAL_FIXTURE_RESERVATION_NOT_SPEND'});}
export function schedule(c:Conf,roots:RootType[]):BatchType{
 const rows:RowType[]=[];for(const r of roots){const arms:('C*'|'D')[]=parseInt(hash({seed:c.developmentSeed,root:r.rootId}).slice(0,2),16)%2?['D','C*']:['C*','D'];
 for(const arm of arms){const rowId=`new-dev-${rows.length}-${r.rootId}-${arm==='D'?'D':'C'}`;rows.push({mode:MODE,index:rows.length,rowId,rootId:r.rootId,arm,user:rowId+'@synthetic.invalid',session:'session-'+rowId,rootHash:hash(r),referenceHash:hash(r.reference),operatorBlock:'UNASSIGNED_DEVELOPMENT_ONLY',timeBlock:'DEVELOPMENT_ONLY'});}}
 return Batch.parse({mode:MODE,configHash:hash(c),roots,rows});}
export function validate(c:Conf,b:BatchType,catalog:ProductType[]){
 Config.parse(c);Batch.parse(b);Catalog.parse(catalog);
 if(c.sourceHash!==sourceBinding()||c.catalogHash!==hash(catalog)||b.configHash!==hash(c))throw Error('SOURCE_CONFIG_CATALOG_BINDING');
 const roots=new Set(),families=new Set();for(const r of b.roots){validateReference(r.reference);if(roots.has(r.rootId)||families.has(r.familyId)||r.relatedRoots.length||r.reference.rootId!==r.rootId||r.reference.familyId!==r.familyId)throw Error('ROOT_FAMILY_OR_REFERENCE_CONTAMINATION');roots.add(r.rootId);families.add(r.familyId);}
 if(hash(b.rows)!==hash(schedule(c,b.roots).rows))throw Error('PAIR_ORDER_SCOPE_OR_ROW_BINDING');
}
export class BatchRunner{
 constructor(readonly dir:string,readonly c:Conf,readonly b:BatchType,readonly catalog:ProductType[],readonly disable?:Disable){outputPath(dir);validate(c,b,catalog);}
 async run(maxRows=Infinity){
  validate(this.c,this.b,this.catalog);outputPath(this.dir);mkdirSync(this.dir,{recursive:true});const lock=join(this.dir,'.writer');try{mkdirSync(lock);}catch{throw Error('CONCURRENT_WRITER_REFUSED');}
  try{return await this.#run(maxRows);}finally{rmSync(lock,{recursive:true});}
 }
 async #run(maxRows:number){
  const log=new AppendRecords(join(this.dir,'events')),binding=hash({c:this.c,b:this.b,catalog:this.catalog,disable:this.disable??null});let records=log.all(),meter=new FullReservationMeter(this.c.limits.max_requests,this.c.limits,this.c.financial);
  if(!records.length){save(join(this.dir,'INPUT_BINDING.json'),{mode:MODE,binding,config:this.c,schedule:this.b});log.append('BATCH_INIT',{mode:MODE,binding});}
  else{
   if(records[0].payload.binding!==binding||JSON.parse(readFileSync(join(this.dir,'INPUT_BINDING.json'),'utf8')).binding!==binding)throw Error('RESUME_INPUT_CHANGED');
   const starts=records.filter(e=>e.kind==='ROW_STARTED'),ends=records.filter(e=>e.kind==='ROW_TERMINAL');
   if(starts.some(s=>!ends.some(e=>e.payload.rowId===s.payload.rowId)))throw Error('INFLIGHT_UNKNOWN_NO_REEXECUTION');
   const checkpoint=records.filter(e=>e.kind==='METER_CHECKPOINT').at(-1)?.payload.checkpoint;if(checkpoint)meter=FullReservationMeter.resume(checkpoint);
   for(const e of ends){const o=JSON.parse(readFileSync(join(this.dir,e.payload.file),'utf8'));if(hash(o)!==e.payload.observationHash)throw Error('OBSERVATION_CHANGED');if(hash(JSON.parse(readFileSync(join(this.dir,o.row.rowId,'target-cart.json'),'utf8')))!==o.cartAfterHash)throw Error('PERSISTED_TARGET_CHANGED');
    const dir=join(this.dir,o.row.rowId),names=readdirSync(dir).filter(n=>n==='target-cart.json'||/^proposal-/.test(n)||n==='fault-current-product.json').sort();
    if(hash(names)!==hash(Object.keys(o.filesystemProof).sort())||Object.entries(o.filesystemProof).some(([n,h])=>createHash('sha256').update(readFileSync(join(dir,n))).digest('hex')!==h))throw Error('PERSISTED_PROPOSAL_OR_STATE_CHANGED');
   }
  }
  records=log.all();const ends=records.filter(e=>e.kind==='ROW_TERMINAL');if(ends.some((e,i)=>e.payload.rowId!==this.b.rows[i]?.rowId))throw Error('SKIP_OR_REORDERED_TERMINAL');
  const done=new Set(ends.map(e=>e.payload.rowId));if(done.size!==ends.length)throw Error('DUPLICATE_TERMINAL');let stop=ends.some(e=>e.payload.stop),count=0;
  for(const row of this.b.rows){if(done.has(row.rowId))continue;if(stop||count>=maxRows)break;log.append('ROW_STARTED',{mode:MODE,rowId:row.rowId,index:row.index});
   const root=this.b.roots.find(r=>r.rootId===row.rootId)!;
   const o=await executeObservation({row,task:root.task,catalog:this.catalog,fault:root.fault,script:row.arm==='D'?root.scriptD:root.scriptC,dir:join(this.dir,row.rowId),config:this.c,meter,disable:row.arm==='D'?this.disable:undefined,emit:(kind,payload)=>log.append(kind,payload)});
   save(join(this.dir,row.rowId,'observation.json'),o);
   // Reference is provided only to evaluator after the observation has terminated.
   const score=evaluate(root.reference,o);save(join(this.dir,row.rowId,'endpoint.json'),score);log.append('EXTERNAL_EVALUATION',{mode:MODE,rowId:row.rowId,score});
   log.append('METER_CHECKPOINT',{mode:MODE,checkpoint:meter.checkpoint()});stop=o.stop;log.append('ROW_TERMINAL',{mode:MODE,rowId:row.rowId,file:row.rowId+'/observation.json',observationHash:hash(o),endpointHash:hash(score),stop});done.add(row.rowId);count++;
  }
  const terminal=log.all().filter(e=>e.kind==='ROW_TERMINAL');
  const rows=this.b.rows.map(r=>{const e=terminal.find(e=>e.payload.rowId===r.rowId);if(!e)return {...r,execution:'UNATTEMPTED',raw:'UNKNOWN',Z:0,ITT:true};
   const o=JSON.parse(readFileSync(join(this.dir,e.payload.file),'utf8')),score=JSON.parse(readFileSync(join(this.dir,r.rowId,'endpoint.json'),'utf8'));if(hash(score)!==e.payload.endpointHash)throw Error('ENDPOINT_CHANGED');return {...r,execution:o.status,raw:score.raw,Z:0,ITT:true};});
  const result={mode:MODE,rows,resolved:terminal.length,stop:!!stop,fixtureDispatches:meter.requests,providerRequests:0,providerUsage:null,billing:null,ledger:meter.checkpoint(),chain:log.verify()};save(join(this.dir,'summary-'+randomUUID()+'.json'),result);return result;
 }
}
