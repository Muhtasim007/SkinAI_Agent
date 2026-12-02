// DEVELOPMENT_OFFLINE. Public coordinator; no evaluator/reference/scorer imports.
import {mkdirSync,existsSync,readFileSync,readdirSync,lstatSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {Manifest,publicSafety,type ManifestType} from './contracts';
import {ROOT,verifySources,sourceBinding,sharedConfig,fileSha} from './bindings';
import {workerCommand,cleanEnv} from './isolation';
import {hash,AppendRecords} from '../runtime/src/maintained/records';
import {save} from '../runtime/src/store';
export function validateManifest(raw:unknown){
 publicSafety(raw);const m=Manifest.parse(raw);verifySources();
 if(m.runnerSourceSha256!==sourceBinding()||m.sharedConfigSha256!==hash(sharedConfig(m.catalog)))throw Error('MANIFEST_SOURCE_CONFIG_MISMATCH');
 if(m.adapter==='OFFLINE_WIRE_CONTROL'&&!m.developmentControls||m.adapter==='DISABLED'&&m.developmentControls)throw Error('ADAPTER_CONTROLS_BINDING');
 const roots=new Set<string>(),families=new Set<string>();
 for(const a of m.assignments){if(m.excludedFamilies.includes(a.rootFamilyToken))throw Error('PREDECLARED_EXCLUDED_FAMILY');if(roots.has(a.rootToken)||families.has(a.rootFamilyToken))throw Error('DUPLICATE_ROOT_OR_FAMILY');roots.add(a.rootToken);families.add(a.rootFamilyToken);}
 const firstC=m.assignments.filter(a=>a.order==='C_STAR_THEN_D').length;
 if(Math.abs(firstC-(m.assignments.length-firstC))>1)throw Error('ORDER_NOT_COUNTERBALANCED');
 return m;
}
export function assignedRows(m:ManifestType){return m.assignments.flatMap(a=>(a.order==='C_STAR_THEN_D'?['C*','D'] as const:['D','C*'] as const).map(arm=>({
 rootToken:a.rootToken,rootFamilyToken:a.rootFamilyToken,arm,
 observationToken:'DEV_OBS_'+hash({root:a.rootToken,arm}).slice(0,24),publicTask:a.publicTask,fault:a.fault,
 operatorBlock:a.operatorBlock,timeBlock:a.timeBlock})));}
export function verifyAllRows(m:ManifestType,rows:any[]){const expected=assignedRows(m);
 if(rows.length!==expected.length||rows.some((r,i)=>r.observationToken!==expected[i].observationToken||r.arm!==expected[i].arm||r.rootToken!==expected[i].rootToken))throw Error('MISSING_DUPLICATED_OR_SWAPPED_OBSERVATION');
 if(rows.some(r=>!['COMPLETED','FAILED','UNKNOWN_STATE','UNATTEMPTED'].includes(r.executionStatus)))throw Error('NONTERMINAL_STATUS');
 return true;
}
export function processFailure(row:ReturnType<typeof assignedRows>[number],manifestSha256:string,exitCode:number){
 return {mode:'DEVELOPMENT_OFFLINE',recordClass:'ACTUAL_WORKER_FAILURE_STATE_UNKNOWN',manifestSha256,
  observation:{row:{rowId:row.observationToken,rootId:row.rootToken,arm:row.arm},status:'UNKNOWN_STATE',stop:true,stateKnown:false,
   final:null,error:{code:'WORKER_PROCESS_FAILED',exitCode},filesystemProof:null,dispatches:[],events:[],actualProviderUsage:null,actualProviderBilling:null},
  providerDispatches:0,providerUsage:null,providerBilling:null,engineDispatchAccountingKnown:false};
}
export async function runPaired(raw:unknown,runName:string,maxNewRows=Infinity){
 const m=validateManifest(raw);
 if(!/^[A-Za-z0-9_-]{1,60}$/.test(runName))throw Error('UNSAFE_RUN_PATH');
 const dir=join(ROOT,'artifacts',runName);if(existsSync(dir)&&lstatSync(dir).isSymbolicLink())throw Error('RUN_SYMLINK');
 mkdirSync(dir,{recursive:true,mode:0o700});const lock=join(dir,'.writer');mkdirSync(lock);
 try{
 const projected=new Map<string,any>();
 for(const a of m.assignments){
  const p=Bun.spawn(['/usr/bin/python3','-E','-s','-B',join(ROOT,'synthetic_core_candidate/interface/project_entry.py')],{cwd:ROOT,env:cleanEnv,
   stdin:Buffer.from(JSON.stringify({rootToken:a.rootToken,task:a.publicTask,catalogSha256:hash(m.catalog)})),stdout:'pipe',stderr:'pipe'});
  const [text,code]=await Promise.all([new Response(p.stdout).text(),p.exited]);
  if(code!==0)throw Error('PUBLIC_INTERFACE_PROJECTION_REJECTED');
  const result=JSON.parse(text);if(hash(result.projectedTask)!==hash(a.publicTask))throw Error('PUBLIC_PROJECTION_CHANGED');
  projected.set(a.rootToken,result);
 }
 const log=new AppendRecords(join(dir,'events')),binding=hash(m),rows=assignedRows(m);
 let events=log.all();
 if(!events.length){save(join(dir,'PUBLIC_INPUT_BINDING.json'),{mode:'DEVELOPMENT_OFFLINE',manifest:m,binding});log.append('RUN_INIT',{binding});}
 else if(events[0].payload.binding!==binding||hash(JSON.parse(readFileSync(join(dir,'PUBLIC_INPUT_BINDING.json'),'utf8')).manifest)!==binding)throw Error('RESUME_BINDING_CHANGED');
 events=log.all();const starts=events.filter(e=>e.kind==='ARM_STARTED'),ends=events.filter(e=>e.kind==='ARM_TERMINATED');
 if(starts.some(s=>!ends.some(e=>s.payload.observationToken===e.payload.observationToken)))throw Error('INFLIGHT_UNKNOWN_NO_REEXECUTION');
 if(ends.some((e,i)=>e.payload.observationToken!==rows[i]?.observationToken))throw Error('TERMINAL_ORDER_OR_DUPLICATION');
 const done:any[]=[];
 for(const e of ends){const value=JSON.parse(readFileSync(join(dir,e.payload.file),'utf8'));
  if(hash(value)!==e.payload.observationSha256)throw Error('OBSERVATION_CHANGED');
  const state=join(dir,e.payload.observationToken),proof=value.observation.filesystemProof;
  if(value.recordClass==='ACTUAL_WORKER_FAILURE_STATE_UNKNOWN'){done.push(value);continue;}
  const names=readdirSync(state).sort();if(hash(names)!==hash(Object.keys(proof).sort())||names.some(n=>lstatSync(join(state,n)).isSymbolicLink()||fileSha(join(state,n))!==proof[n]))throw Error('PERSISTED_STATE_OR_RECEIPT_CHANGED');
  done.push(value);
 }
 let stop=done.some(v=>v.observation.stop),count=0;
 for(const row of rows.slice(done.length)){
  if(stop||count>=maxNewRows)break;
  const index=rows.indexOf(row),stateDirectory=runName+'/'+row.observationToken;
  log.append('ARM_STARTED',{observationToken:row.observationToken,index,arm:row.arm,publicTaskHash:hash(row.publicTask)});
  const job={mode:'DEVELOPMENT_OFFLINE',launch:false,sourceSha256:sourceBinding(),manifestSha256:binding,index,
  rootToken:row.rootToken,arm:row.arm,observationToken:row.observationToken,publicTask:projected.get(row.rootToken).projectedTask,catalog:m.catalog,fault:row.fault,
   provisionalModel:m.provisionalModel,adapter:m.adapter,...m.developmentControls?{developmentControls:m.developmentControls}:{},stateDirectory};
  const child=Bun.spawn(workerCommand(join(ROOT,'artifacts',stateDirectory)),{cwd:ROOT,env:cleanEnv,stdin:Buffer.from(JSON.stringify(job)),stdout:'pipe',stderr:'pipe'});
  const [stdout,stderr,code]=await Promise.all([new Response(child.stdout).text(),new Response(child.stderr).text(),child.exited]);
  let value:any;
  try{value=JSON.parse(stdout);if(code!==0||value.error||value.providerDispatches!==0||value.manifestSha256!==binding||value.observation.row.rowId!==row.observationToken)throw Error('WORKER_OUTPUT_BINDING');}
  catch{log.append('ARM_WORKER_FAILURE',{observationToken:row.observationToken,exitCode:code,error:'WORKER_FAILED_STATE_UNKNOWN',stderrBytes:Buffer.byteLength(stderr)});value=processFailure(row,binding,code);}
  save(join(dir,row.observationToken+'.json'),value);done.push(value);count++;
  log.append('ARM_TERMINATED',{observationToken:row.observationToken,file:row.observationToken+'.json',observationSha256:hash(value),status:value.observation.status,stop:value.observation.stop});
  stop=!!value.observation.stop;
 }
 const dispositions=rows.map((r,i)=>({rootToken:r.rootToken,rootFamilyToken:r.rootFamilyToken,arm:r.arm,observationToken:r.observationToken,
  executionStatus:done[i]?.observation.status??'UNATTEMPTED',stopReason:done[i]?null:stop?'PRIOR_UNKNOWN_OR_STOP':'OFFLINE_PAUSE',
  observationFile:done[i]?r.observationToken+'.json':null,semanticOutcome:null,reviewStatus:'MISSING',providerUsage:null,providerBilling:null}));
 verifyAllRows(m,dispositions);
 const result={mode:'DEVELOPMENT_OFFLINE',recordClass:'LOCAL_ENGINEERING_INTEGRATION_NOT_STUDY_RESULTS',manifestSha256:binding,
  rows:dispositions,stop,completedRecords:done.length,assignedRows:rows.length,realProviderDispatches:0,
  developmentAdapterAttempts:done.some(v=>v.engineDispatchAccountingKnown===false)?null:done.reduce((n,v)=>n+v.observation.dispatches.length,0),
  providerUsage:null,providerBilling:null,semanticRatings:0,chain:log.verify(),sourceSha256:sourceBinding()};
 log.append('RUN_SNAPSHOT',{summaryHash:hash(result)});save(join(dir,'summary-'+log.verify().records+'.json'),result);return result;
 }finally{rmSync(lock,{recursive:true});}
}
