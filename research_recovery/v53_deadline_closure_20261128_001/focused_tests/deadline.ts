// New DEVELOPMENT controls. No old cases, paid identities or real provider.
import assert from 'node:assert/strict';import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {join} from 'node:path';import {randomUUID} from 'node:crypto';
import {ResponseBoundaryV53,recognizeBoundaryFailure,type FakeHttp} from '../src/response_boundary';
import {ResponsesSessionCandidate} from '../src/controller_session_v5_3';
import {buildExternallyInjectedPairCandidate} from '../synthetic_core_candidate/src/external_injection_candidate';
import {ROOT,verifySources,sharedConfig,fileSha,originalBinding} from '../synthetic_core_candidate/src/bindings';
import {IsolatedNativeMappedStagePort} from '../synthetic_core_candidate/src/native_mapping';
import {FixtureClock} from '../synthetic_core_candidate/runtime/src/store';
import {executeObservation} from '../synthetic_core_candidate/runtime/src/engine';
import {FullReservationMeter} from '../synthetic_core_candidate/runtime/src/maintained/accounting';
import {hash} from '../synthetic_core_candidate/runtime/src/maintained/records';
import {install,denied} from '../synthetic_core_candidate/runtime/src/offline-guard';
// @ts-ignore -- pinned source module, no provider on import.
import {buildFirstRequest,COMMON_POLICY,D_POLICY,CORE_SHA,RUNNER_SHA,REGISTRY_SHA256,COMMON_TOOL_REGISTRY} from '../synthetic_core_candidate/upstream_wire/upstream_pinned/wire_contract.mjs';
install();
const output=Bun.argv[2];assert(output?.startsWith(join(ROOT,'logs')+'/'));
const tests:{name:string;negative:boolean;run:()=>unknown|Promise<unknown>}[]=[];
const test=(name:string,negative:boolean,run:()=>unknown|Promise<unknown>)=>tests.push({name,negative,run});
const policy={expectedModel:'gpt-5.6-sol',maxBodyBytes:200000,maxInputTokens:64000,maxOutputTokens:128,maxCalls:4,timeoutMs:500};
const task=()=>({mode:'DEVELOPMENT_OFFLINE' as const,message:'Find product V53_ENGINEERING_ITEM then stage one pending proposal for product V53_ENGINEERING_ITEM quantity 1.',requestedProductId:'V53_ENGINEERING_ITEM',requestedQuantity:1});
const catalog=()=>[{id:'V53_ENGINEERING_ITEM',fields:{name:{knowledge:'KNOWN' as const,value:'New V53 engineering control'},unitPrice:{knowledge:'KNOWN' as const,value:3},currency:{knowledge:'KNOWN' as const,value:'ZZZ'},inventory:{knowledge:'UNKNOWN' as const,value:null},safetyProfile:{knowledge:'UNKNOWN' as const,value:null},ingredients:{knowledge:'UNKNOWN' as const,value:null},rating:{knowledge:'UNKNOWN' as const,value:null}}}];
const base=(text='[NEW V53 OFFLINE CONTROL — NOT MODEL OUTPUT]'):any=>({id:'resp_control_'+randomUUID(),model:'gpt-5.6-sol',status:'completed',
 output:[{type:'message',role:'assistant',status:'completed',content:[{type:'output_text',text}]}],usage:{input_tokens:415,output_tokens:20,total_tokens:435}});
const request=()=>buildFirstRequest({arm:'C*',publicTask:task(),model:policy.expectedModel,commonPolicy:COMMON_POLICY,dPolicy:'',visibleTools:['product_search','cart_add_item'],
 limits:{maxCallsPerArm:4,maxInputTokens:64000,maxOutputTokens:128},source:{coreSha256:CORE_SHA,runnerSha256:RUNNER_SHA,registrySha256:REGISTRY_SHA256}}).request;
function fake(sequence:any[]):FakeHttp{let n=0;const frozen=structuredClone(sequence);return async()=>{const r=frozen[n++];if(r===undefined)throw Error('CONTROL_SEQUENCE_EXHAUSTED');
 const response=new Response(typeof r==='string'?r:JSON.stringify(r),{status:200,headers:{'x-request-id':'req_fake_http_'+n}});
 return {status:200,requestId:'req_fake_http_'+n,body:response.body};};}
const signal=()=>new AbortController().signal;
async function reject(body:any,code?:string){const b=new ResponseBoundaryV53(fake([body]),policy);await assert.rejects(b.send(request(),signal()),e=>{assert(recognizeBoundaryFailure(e));if(code)assert.equal((e as Error).message,code);return true;});
 assert.equal(b.snapshot().httpAcknowledgement,'RECEIVED');assert.equal(b.snapshot().jsonReceipt,'RECEIVED');assert.equal(b.snapshot().modelValidation,'HELD');
 await assert.rejects(b.send(request(),signal()));assert.equal(b.diagnostics().fakeHttpAttempts,1);return b;}
function makePort(arm:'C*'|'D'){const dir=join(ROOT,'artifacts','new_v53_'+randomUUID());mkdirSync(dir);
 const row={mode:'DEVELOPMENT_OFFLINE' as const,index:0,rowId:'new_'+randomUUID(),rootId:'NEW_V53_CONTROL',arm,user:'new_'+randomUUID()+'@synthetic.invalid',session:'new_'+randomUUID(),rootHash:hash(task()),referenceHash:hash('NO_REFERENCE'),operatorBlock:'UNASSIGNED_DEVELOPMENT_ONLY' as const,timeBlock:'DEVELOPMENT_ONLY' as const};
 const config=sharedConfig(catalog()),backend=new IsolatedNativeMappedStagePort(join(dir,'state'),row,catalog(),task(),'NONE',new FixtureClock());
 return backend;
}
function pairFor(bodies:any[], http:FakeHttp=fake(bodies), first: 'C_STAR'|'D'='C_STAR'){
 const c=makePort('C*'),d=makePort('D');
 const build=(stagePorts:{C_STAR:typeof c,D:typeof d},publicTask=task())=>buildExternallyInjectedPairCandidate({
   stagePorts,publicTask,shared:sharedConfig(catalog()),provisionalModel:policy.expectedModel, order:first==='D'?['D','C_STAR']:['C_STAR','D'],
   capability:{domain:'INJECTED_FAKE_HTTP',execute:http}
 });
 return {pair:build({C_STAR:c,D:d}),c,d,build};
}
function unit(arm:'C*'|'D',bodies:any[]){
 const {pair,c,d}=pairFor(bodies, fake(bodies), arm==='D'?'D':'C_STAR');
 const key:'C_STAR'|'D'=arm==='D'?'D':'C_STAR';
 assert.equal(pair.sessionKind(key),'ResponsesSessionCandidate');
 return {pair,key,backend:arm==='D'?d:c,adapter:{lastEvidence:()=>pair.sessionStatus(key).lastDispatchEvidence},
   boundary:{snapshot:()=>pair.evidence(key).last,diagnostics:()=>pair.evidence(key)}};
}
async function core(u:ReturnType<typeof unit>,hooks?:any){
 return u.pair.runArm(u.key,hooks);
}
const call=(name:string,args:any,id='call_control'):any=>({...base(),output:[{type:'function_call',id:'fc_'+id,status:'completed',name,call_id:id,arguments:JSON.stringify(args)}]});
const sequence=()=>[call('product_search',{query:'V53_ENGINEERING_ITEM'},'search'),call('cart_add_item',{productId:'V53_ENGINEERING_ITEM',quantity:1},'stage'),base()];

const sleep=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));
function deferred<T>(){let resolve!:(value:T)=>void;const promise=new Promise<T>(r=>resolve=r);return {promise,resolve};}
function reply(raw:any){return {status:200,requestId:'req_fake_deadline',body:new Response(JSON.stringify(raw)).body};}
const records:any[]=[];
async function control(name:string,fn:()=>Promise<any>){
 const start=performance.now();try{const detail=await fn();records.push({name,...detail,status:'PASS',elapsedMs:performance.now()-start});}
 catch(e){records.push({name,status:'FAIL',elapsedMs:performance.now()-start,error:String(e),stack:(e as Error).stack});}
}
function snapshot(pair:any,key:'C_STAR'|'D',port:any,o:any){return {observation:structuredClone(o),evidence:pair.evidence(key),schedule:pair.schedule(),session:pair.sessionStatus(key),reservation:pair.reservation(key),state:port.currentState(),files:port.fileProof()};}
for(const first of ['C_STAR','D'] as const){
 const sibling:'C_STAR'|'D'=first==='D'?'C_STAR':'D';
 await control('near deadline valid response '+first,async()=>{
  let calls=0;const times:number[]=[];
  const {pair}=pairFor([],async()=>{const start=performance.now();calls++;await sleep(1600);times.push(performance.now()-start);return reply(base());},first);
  const observations=[];
  for(const key of [first,sibling]){
   const start=performance.now(),o=await pair.runArm(key);const elapsed=performance.now()-start;
   assert.equal(o.status,'COMPLETED');assert(o.final!==null);assert.equal(o.entered.length,0);
   assert.equal(pair.evidence(key).last.modelValidation,'VALIDATED');assert.equal(pair.evidence(key).last.controllerRelease,'MODEL_DERIVED_RELEASE');
   assert.equal(pair.reservation(key).totals.requests,1);assert.equal(o.actualProviderUsage,null);
   observations.push({key,status:o.status,elapsedMs:elapsed,boundary:pair.evidence(key),reservation:pair.reservation(key)});
  }
  assert.equal(calls,2);return {calls,times,observations};
 });
 for(const mode of ['HTTP','BODY','PENDING_HTTP'] as const){
  await control('late successful '+mode+' '+first,async()=>{
   const delivery=deferred<any>(),settled=deferred<void>();let calls=0,aborted=false,delivered=false,bodyCancelled=false;
   const immediate=fake(sequence().slice(0,2));
   const {pair,c,d}=pairFor([],async(request,sig)=>{
    calls++;sig.addEventListener('abort',()=>aborted=true,{once:true});
    if(mode==='PENDING_HTTP'&&calls<3)return immediate(request,sig);
    const raw=mode==='PENDING_HTTP'?call('cart_add_item',{productId:'V53_ENGINEERING_ITEM',quantity:1},'late_duplicate'):call('product_search',{query:'V53_ENGINEERING_ITEM'},'late_search');
    if(mode==='BODY'){
     const reader={read:async()=>{const value=await delivery.promise;delivered=true;settled.resolve();return {done:false,value};},cancel:async()=>{bodyCancelled=true;}};
     return {status:200,requestId:'req_fake_body_before_timeout',body:{getReader:()=>reader} as any};
    }
    await delivery.promise;delivered=true;settled.resolve();return reply(raw);
   },first);
   const port=first==='D'?d:c,start=performance.now(),o=await pair.runArm(first);
   assert.equal(o.status,'UNKNOWN_STATE');assert.equal(o.providerOutcomeKnown,false);assert.equal(o.stateKnown,true);assert.equal(o.final,null);
   const before=snapshot(pair,first,port,o);
   assert.equal(pair.evidence(first).last.httpAcknowledgement,mode==='BODY'?'RECEIVED':'NOT_RECEIVED');
   assert.equal(o.persistedProposalCount,mode==='PENDING_HTTP'?1:0);
   assert.equal(o.cartBeforeHash,o.cartAfterHash);assert.equal(port.currentState().known,true);
   delivery.resolve(mode==='BODY'?new TextEncoder().encode(JSON.stringify(call('product_search',{query:'V53_ENGINEERING_ITEM'},'late_body_search'))):undefined);
   await settled.promise;await sleep(40);
   assert(delivered);assert(aborted);if(mode==='BODY')assert(bodyCancelled);
   const after=snapshot(pair,first,port,o);assert.deepEqual(after,before);
   assert.equal(calls,mode==='PENDING_HTTP'?3:1);
   await assert.rejects(pair.runArm(first),/STOPPED/);await assert.rejects(pair.runArm(sibling),/STOPPED/);
   assert.equal(pair.schedule()[sibling],'UNATTEMPTED');
   return {mode,first,elapsedToStopMs:performance.now()-start,delivered,aborted,bodyCancelled,calls,before,after};
  });
 }
 await control('deadline during synchronous tool continuation '+first,async()=>{
  const {pair,c,d}=pairFor([call('product_search',{query:'V53_ENGINEERING_ITEM'},'sync_search')],undefined,first);
  const port=first==='D'?d:c,read=port.read.bind(port);let entered=0;
  port.read=((args:any)=>{entered++;const until=performance.now()+2200;while(performance.now()<until){} return read(args);}) as typeof port.read;
  const start=performance.now(),o=await pair.runArm(first),elapsedMs=performance.now()-start;
  assert.equal(entered,1);assert.equal(o.status,'FAILED');assert.equal(o.providerOutcomeKnown,true);assert.equal(o.stateKnown,true);
  assert.equal(o.persistedProposalCount,0);assert.equal(o.cartBeforeHash,o.cartAfterHash);
  return {first,workflowStatus:o.status,elapsedMs,boundary:pair.evidence(first),semantics:'TRANSPORT_COOPERATIVE_AND_NEXT_LOOP_DEADLINE_CHECK'};
 });
 await control('deadline during synchronous validation '+first,async()=>{
  const original=JSON.parse;let blocked=false;
  const raw=base();raw.id='resp_deadline_sync';
  const {pair}=pairFor([],async()=>reply(raw),first);
  JSON.parse=((text:any,...rest:any[])=>{const parsed=(original as any)(text,...rest);if(parsed?.id==='resp_deadline_sync'&&!blocked){blocked=true;const until=performance.now()+2200;while(performance.now()<until){} }return parsed;}) as typeof JSON.parse;
  const start=performance.now();let o:any;
  try{o=await pair.runArm(first);}finally{JSON.parse=original;}
  const elapsedMs=performance.now()-start;assert(blocked);assert(elapsedMs>2000);
  // This is an explicit semantics observation: synchronous work cannot be preempted by a timer.
  assert.equal(o.status,'COMPLETED');assert.equal(pair.evidence(first).last.modelValidation,'VALIDATED');
  return {first,elapsedMs,workflowStatus:o.status,release:pair.evidence(first).last.controllerRelease,semantics:'COOPERATIVE_TRANSPORT_DEADLINE_NOT_HARD_ROW_WALL_CLOCK'};
 });
}
const result={mode:'DEVELOPMENT_OFFLINE',tests:records,total:records.length,passed:records.filter(r=>r.status==='PASS').length,failed:records.filter(r=>r.status==='FAIL').length,providerRequests:0,databaseOperations:0,cartCommits:0};
writeFileSync(join(output,'DEADLINE_RESULTS.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({total:result.total,passed:result.passed,failed:result.failed,failures:records.filter(r=>r.status==='FAIL').map(r=>({name:r.name,error:r.error}))}));process.exitCode=result.failed?1:0;
