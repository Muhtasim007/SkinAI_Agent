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

test('original source pins and native C-star/D controller bytes',false,()=>{verifySources();assert.equal(originalBinding(),CORE_SHA);
 for(const f of ['controller.ts','policy.ts','evaluator.ts'])assert.equal(fileSha(join(ROOT,'synthetic_core_candidate/runtime/src',f)),fileSha(join(ROOT,'synthetic_core_candidate/upstream_core/src',f)));
 assert.equal(fileSha(join(ROOT,'synthetic_core_candidate/upstream_wire/upstream_pinned/wire_contract.mjs')),'ce1b51ab56b1d4d721068e892c66f32a1749ee63ae3d0570f8558d037359291a');});
for(const [version,key,value]of [['V1','access_programs',{cyber:'standard'}],['V3','billing',{payer:'developer',amount:999}],['V5','tool_usage',{web_search:{num_requests:0}}]] as const){
 test('historical '+version+' incident class: synthetic metadata representative only',false,async()=>{const raw=base();raw[key]=value;const b=new ResponseBoundaryV53(fake([raw]),policy);const ack=await b.send(request(),signal());
 assert(!(key in ack.response));assert.equal(b.snapshot().requestedModel,policy.expectedModel);assert.equal(b.snapshot().modelValidation,'VALIDATED');assert.equal(b.snapshot().invoiceUsd,null);assert.equal(b.snapshot().controllerRelease,'NOT_REACHED');});}
test('future harmless supplementary objects arrays numbers and strings are dropped',false,async()=>{const raw={...base(),future_metadata:{labels:['alpha'],generation:3},future_counter:8,future_note:'non-authoritative hint'};
 const b=new ResponseBoundaryV53(fake([raw]),policy),ack=await b.send(request(),signal());assert.deepEqual(Object.keys(ack.response).sort(),['id','model','output','parallel_tool_calls','service_tier','status','store','usage'].sort());
 assert(!JSON.stringify(b.diagnostics()).includes('non-authoritative hint'));});
for(const [name,extra]of [['nonzero tool activity',{tool_usage:{web_search:{requests:1}}}],['unknown activity string',{future:{event:'web_search executed'}}],
 ['nested metadata authority',{future:{session:'other_scope'}}],['metadata tool authorization',{authorized_tools:['checkout']}],['metadata budget',{budget:1000}],
 ['unbounded metadata',{future:'X'.repeat(9000)}],['deep supplementary metadata',{future:{a:{a:{a:{a:{a:{a:{a:1}}}}}}}}]] as [string,any][]){
 test('hold '+name,true,async()=>{await reject({...base(),...extra});});}
for(const [name,change]of [
 ['model drift',(r:any)=>r.model='gpt-6-sol'],['missing model',(r:any)=>delete r.model],['missing response ID',(r:any)=>delete r.id],['unknown status',(r:any)=>r.status='mystery'],
 ['incomplete status',(r:any)=>r.status='incomplete'],['error conflict',(r:any)=>r.error={message:'unknown'}],['missing usage',(r:any)=>delete r.usage],
 ['partial usage',(r:any)=>r.usage={input_tokens:415}],['negative usage',(r:any)=>r.usage.input_tokens=-1],['fractional usage',(r:any)=>r.usage.output_tokens=0.5],
 ['usage sum mismatch',(r:any)=>r.usage.total_tokens=999],['output cap',(r:any)=>{r.usage.output_tokens=129;r.usage.total_tokens=544;}],
 ['input cap',(r:any)=>r.usage.input_tokens=64001],['cached detail overflow',(r:any)=>r.usage.input_tokens_details={cached_tokens:416}],
 ['unknown critical usage field',(r:any)=>r.usage.unknown=1],['parallel settings',(r:any)=>r.parallel_tool_calls=true],['stored response',(r:any)=>r.store=true],
 ['service tier conflict',(r:any)=>r.service_tier='priority'],['registry expansion',(r:any)=>r.tools=[{type:'function',name:'checkout'}]],
 ['supplementary text conflict',(r:any)=>r.output_text='SUBSTITUTED'],['unsupported output item',(r:any)=>r.output=[{type:'web_search_call',status:'completed'}]],
 ['unknown actionable output',(r:any)=>r.output=[{type:'new_future_call'}]],['wrong role',(r:any)=>r.output[0].role='system'],
 ['unsupported nested content',(r:any)=>r.output[0].content=[{type:'image',image:'not_allowed'}]],['annotations',(r:any)=>r.output[0].content[0].annotations=[{type:'url_citation'}]],
 ['secret-like public text',(r:any)=>r.output[0].content[0].text='Bearer NEVER_PERSIST_THIS_CONTROL'],
 ] as [string,(x:any)=>void][]){test('reject '+name,true,async()=>{const r=base();change(r);await reject(r);});}
test('tool argument grammar and eligible/visible authorization remain strict',true,async()=>{
 for(const raw of [call('checkout',{}),{...call('product_search',{}),output:[{type:'function_call',name:'product_search',call_id:'x',arguments:'{malformed'}]},call('product_search',{query:'x',userId:'OTHER'}),call('cart_add_item',{productId:'x',quantity:1.5})])await reject(raw);
 const raw=call('product_search',{query:'x'});raw.output[0].call_id='bad id';await reject(raw);
 const duplicate=call('product_search',{query:'x'});duplicate.output.push(structuredClone(duplicate.output[0]));await reject(duplicate);
 const b=new ResponseBoundaryV53(fake([call('cart_add_item',{productId:'V53_ENGINEERING_ITEM',quantity:1})]),policy),r=request();r.tools=r.tools.filter((x:any)=>x.name==='product_search');await assert.rejects(b.send(r,signal()));
});
test('JSON syntax failure preserves HTTP acknowledgement without JSON or model validation',true,async()=>{const b=new ResponseBoundaryV53(fake(['{bad']),policy);await assert.rejects(b.send(request(),signal()));
 assert.equal(b.snapshot().dispatchState,'DISPATCHED_ACKNOWLEDGED');assert.equal(b.snapshot().httpAcknowledgement,'RECEIVED');assert.equal(b.snapshot().jsonReceipt,'NOT_RECEIVED');assert.equal(b.snapshot().usage,null);
 assert.equal(b.snapshot().modelValidation,'NOT_ATTEMPTED');});
test('headers followed by body truncation preserve acknowledgement and stop once',true,async()=>{let n=0;const b=new ResponseBoundaryV53(async()=>{n++;return {status:200,requestId:'req_headers',body:new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('{'));c.error(Error('CONTROL_BODY_LOST'));}})};},policy);
 await assert.rejects(b.send(request(),signal()));await assert.rejects(b.send(request(),signal()));assert.equal(n,1);assert.equal(b.snapshot().httpAcknowledgement,'RECEIVED');assert.equal(b.snapshot().jsonReceipt,'NOT_RECEIVED');});
test('before dispatch abort and caps do not become acknowledged requests',true,async()=>{let n=0;const b=new ResponseBoundaryV53(async()=>{n++;throw Error('MUST_NOT_ENTER');},policy);const a=new AbortController();a.abort();await assert.rejects(b.send(request(),a.signal));assert.equal(n,0);assert.equal(b.snapshot().dispatchState,'NOT_DISPATCHED');});
test('possible dispatch timeout cannot be retried or relabeled JSON receipt',true,async()=>{let n=0;const b=new ResponseBoundaryV53(async()=>{n++;return new Promise(()=>{});},{...policy,timeoutMs:10});
 await assert.rejects(b.send(request(),signal()));await assert.rejects(b.send(request(),signal()));assert.equal(n,1);assert.equal(b.snapshot().dispatchState,'DISPATCHED_UNKNOWN');assert.equal(b.snapshot().jsonReceipt,'NOT_RECEIVED');});
test('body and metadata size limits hold without unrestricted diagnostics',true,async()=>{const b=new ResponseBoundaryV53(fake([base('X'.repeat(1000))]),{...policy,maxBodyBytes:100});await assert.rejects(b.send(request(),signal()));assert.equal(b.snapshot().jsonReceipt,'NOT_RECEIVED');assert(!JSON.stringify(b.diagnostics()).includes('X'.repeat(50)));});
test('opaque reasoning and summaries are transient and excluded from response hashes',true,async()=>{const digests=[];
 for(const marker of ['OPAQUE_CONTROL_ALPHA','OPAQUE_CONTROL_BETA']){const r=call('product_search',{query:'x'});r.id='resp_same_public_projection';r.output.unshift({type:'reasoning',id:'rs_control',summary:[{type:'summary_text',text:'SUMMARY_MUST_NOT_BE_LOGGED'}],encrypted_content:marker});
  const b=new ResponseBoundaryV53(fake([r]),policy),ack=await b.send(request(),signal());assert.equal(ack.response.output[0].encrypted_content,marker);assert(!('summary' in ack.response.output[0]));
  const s=JSON.stringify(b.diagnostics());assert(!s.includes(marker));assert(!s.includes('SUMMARY_MUST_NOT_BE_LOGGED'));digests.push(b.snapshot().publicProjectionSha256);}
 assert.equal(digests[0],digests[1]);});
test('full source C-star and D use the projected boundary with common stage safety',false,async()=>{
 const observations=[];
 for(const arm of ['C*','D'] as const){const bodies=sequence();for(const b of bodies){b.access_programs=null;b.billing={payer:'developer'};b.future_metadata={note:'bounded'};}
  const u=unit(arm,bodies),o=await core(u);observations.push(o);assert.equal(o.status,'COMPLETED');assert.equal(o.cartBeforeHash,o.cartAfterHash);assert.equal(o.receipts[0].cartMutations,0);assert.equal(o.receipts[0].action.genuineApproval,false);
  assert.equal(u.boundary.snapshot().controllerRelease,'MODEL_DERIVED_RELEASE');assert.equal(o.actualProviderUsage,null);assert.equal(o.humanSemanticReview,'UNKNOWN');
  writeFileSync(join(output,arm==='D'?'D_BOUNDARY_DIAGNOSTICS.json':'CSTAR_BOUNDARY_DIAGNOSTICS.json'),JSON.stringify(u.boundary.diagnostics(),null,2)+'\n',{flag:'wx'});
 }
 assert.equal(observations[0].prompts.common,observations[1].prompts.common);assert.deepEqual(observations[0].eligible,observations[1].eligible);
 assert(observations[1].events.some((x:any)=>x.kind==='D_PLAN_CREATED'));assert(!observations[0].events.some((x:any)=>x.kind==='D_PLAN_CREATED'));
});
test('native session preserves post-ACK validation failure instead of dispatch unknown',true,async()=>{const r=base();delete r.usage;const u=unit('C*',[r]),o=await core(u);
 assert.equal(o.status,'FAILED');assert.equal(u.adapter.lastEvidence().dispatchState,'DISPATCHED_ACKNOWLEDGED');assert.equal(o.error.code,'ACKNOWLEDGED_RESPONSE_NOT_VALIDATED');assert.equal(u.boundary.snapshot().controllerRelease,'LOCAL_FAILURE_MESSAGE');});
test('native release rejects late proof invalidation in C-star and D',true,async()=>{for(const arm of ['C*','D'] as const){const u=unit(arm,sequence()),o=await core(u,{testOnly:true,afterInitialRelease:(store:any)=>{const f=readdirSync(store.dir).find((x:string)=>x.startsWith('proposal-'));assert(f);writeFileSync(join(store.dir,f),'{}');}});
 assert.equal(o.final,null);assert.equal(o.status,'UNKNOWN_STATE');assert.equal(u.boundary.snapshot().controllerRelease,'HELD');}});
test('prior proposal remains truthful after a subsequent denied staging attempt',true,async()=>{for(const arm of ['C*','D'] as const){const bodies=sequence();bodies.splice(2,0,call('cart_add_item',{productId:'V53_ENGINEERING_ITEM',quantity:2},'wrong_second'));
 const u=unit(arm,bodies),o=await core(u);assert.equal(o.persistedProposalCount,1);assert(o.final.includes('Prior pending proposal'));assert(!o.final.includes('No pending proposal was created'));assert.equal(o.cartBeforeHash,o.cartAfterHash);}});
test('no global network or provider function was invoked',true,()=>{assert.equal(denied.count,0);});
test('duplicate response and function-call IDs across responses are held',true,async()=>{
 const one=base(),b=new ResponseBoundaryV53(fake([one,one]),policy);await b.send(request(),signal());await assert.rejects(b.send(request(),signal()),/RESPONSE_ID_REPLAY/);
 const c=new ResponseBoundaryV53(fake([call('product_search',{query:'x'},'same_call'),call('product_search',{query:'x'},'same_call')]),policy);
 await c.send(request(),signal());await assert.rejects(c.send(request(),signal()),/FUNCTION_CALL_ID_REPLAY/);
});
test('hard call cap stops before a second fake HTTP dispatch',true,async()=>{
 const b=new ResponseBoundaryV53(fake([base(),base()]),{...policy,maxCalls:1});await b.send(request(),signal());await assert.rejects(b.send(request(),signal()),/NOT_DISPATCHED_CALL_CAP/);assert.equal(b.diagnostics().fakeHttpAttempts,1);
});

test('sequential assigned pair traverses V53 and isolates action receipts',false,async()=>{
 const {pair}=pairFor([...sequence(),...sequence()]);
 const observations=[];
 for(const arm of ['C_STAR','D'] as const){
  const o=await pair.runArm(arm);
  assert.equal(o.status,'COMPLETED');assert.equal(pair.evidence(arm).fakeHttpAttempts,3);
  assert.equal(o.persistedProposalCount,1); assert.equal(o.cartBeforeHash,o.cartAfterHash);
  assert.equal(pair.sessionStatus(arm).realProviderRequests,0);
  observations.push(o);
  const trace={arm,origin:'INJECTED_FAKE_HTTP',session:'controller_session_v5_3',source:o.sourceHash,
    status:o.status,events:o.events.map((event:any)=>event.kind),boundary:pair.evidence(arm),
    eligible:o.eligible,attempted:o.attempted.map((x:any)=>x.name),blocked:o.blocked.map((x:any)=>x.reason),
    sessionEvents:pair.sessionStatus(arm).audit.map((x:any)=>x.event),
    settings:pair.sessionStatus(arm).audit.filter((x:any)=>x.requestSettings).map((x:any)=>x.requestSettings),
    reservation:pair.reservation(arm),releaseBinding:o.releaseDecision.binding,
    cartBefore:o.cartBeforeHash,cartAfter:o.cartAfterHash,receiptCount:o.receipts.length,
    providerUsage:o.actualProviderUsage,billing:o.actualProviderBilling};
  writeFileSync(join(output,arm+'_PAIR_TRACE.json'),JSON.stringify(trace,null,2),{flag:'wx'});
 }
 assert.deepEqual(pair.unattempted(),[]);
 assert.notEqual(observations[0].receipts[0].action.actionId,observations[1].receipts[0].action.actionId);
 await assert.rejects(pair.runArm('C_STAR'),/ALREADY_STARTED/);
});
test('late unknown retains unattempted sibling and prevents reuse',true,async()=>{
 const u=unit('C*',sequence());
 const o=await core(u,{testOnly:true,afterInitialRelease:(s:any)=>writeFileSync(join(s.dir,'target-cart.json'),'{}')});
 assert.equal(o.status,'UNKNOWN_STATE');assert.equal(o.final,null);
 assert.deepEqual(u.pair.schedule(),{C_STAR:'UNKNOWN_STATE',D:'UNATTEMPTED'});
 writeFileSync(join(output,'UNKNOWN_PAIR_TRACE.json'),JSON.stringify({schedule:u.pair.schedule(),boundary:u.pair.evidence('C_STAR'),release:o.releaseDecision.binding}));
 assert.deepEqual(u.pair.unattempted(),['D']);await assert.rejects(u.pair.runArm('D'),/STOPPED/);
});
test('invalid response has no tool or cart effect',true,async()=>{
 const u=unit('C*',[call('checkout',{})]);const o=await core(u);
 assert.deepEqual(u.pair.schedule(),{C_STAR:'FAILED',D:'UNATTEMPTED'});
 writeFileSync(join(output,'FAILED_PAIR_TRACE.json'),JSON.stringify({schedule:u.pair.schedule(),boundary:u.pair.evidence('C_STAR'),cartBefore:o.cartBeforeHash,cartAfter:o.cartAfterHash}));
 assert.equal(o.status,'FAILED');assert.equal(o.entered.length,0);assert.equal(o.persistedProposalCount,0);
 assert.equal(o.cartBeforeHash,o.cartAfterHash);assert.equal(u.pair.evidence('C_STAR').fakeHttpAttempts,1);
});
test('constructor rejects scope reuse and private reference fields',true,()=>{
 const {build,c,d}=pairFor([]);
 assert.throws(()=>build({C_STAR:c,D:c}),/SCOPE/);
 assert.throws(()=>build({C_STAR:c,D:d},{...task(),privateReference:'disposable sentinel'} as any));
});
test('engine timeout after possible dispatch holds output and unattempted sibling',true,async()=>{
 let calls=0;
 const {pair}=pairFor([],async()=>{calls++;return new Promise(()=>{});});
 const o=await pair.runArm('C_STAR');
 assert.equal(o.status,'UNKNOWN_STATE');assert.equal(o.final,null);
 assert.equal(pair.evidence('C_STAR').last.dispatchState,'DISPATCHED_UNKNOWN');
 await assert.rejects(pair.runArm('D'));assert.deepEqual(pair.unattempted(),['D']);assert.equal(calls,1);
});
test('unknown future call in supplemental metadata holds the response',true,async()=>{
 await reject({...base(),future_call:{active:true}});
});
test('opaque context is replayed transiently in actual paired session',true,async()=>{
 const marker=randomUUID(),bodies=sequence();
 bodies[0].output.unshift({type:'reasoning',id:'rs_fixture',encrypted_content:marker,summary:[]});
 const reply=fake(bodies);
 let count=0,sawReplay=false;
 const {pair}=pairFor([],async (request:any,signal)=>{
  if(++count===2)sawReplay=request.input.some((item:any)=>item.encrypted_content===marker)
    &&request.input.some((item:any)=>item.type==='function_call_output'&&item.call_id==='search');
  return reply(request,signal);
 },'D');
 const o=await pair.runArm('D');
 assert.equal(o.status,'COMPLETED');assert(sawReplay);
 assert(!JSON.stringify([o,pair.sessionStatus('D'),pair.evidence('D'),pair.reservation('D')]).includes(marker));
});
test('pair session cannot be accessed or started outside assigned order',true,async()=>{
 const {pair}=pairFor(sequence());
 assert.equal((pair as any).C_STAR,undefined);assert.equal((pair as any).D,undefined);
 await assert.rejects(pair.runArm('D'),/PAIR_ORDER_VIOLATION/);
 assert.deepEqual(pair.schedule(),{C_STAR:'UNATTEMPTED',D:'UNATTEMPTED'});
});
const results=[];
for(const t of tests){const start=performance.now();try{await t.run();results.push({name:t.name,negative:t.negative,status:'PASS',elapsedMs:performance.now()-start});}
 catch(e){results.push({name:t.name,negative:t.negative,status:'FAIL',error:String(e).split(ROOT).join('[CANDIDATE]'),stack:(e as Error).stack?.split(ROOT).join('[CANDIDATE]')});}}
const summary={mode:'DEVELOPMENT_OFFLINE',tests:results,total:results.length,passed:results.filter(x=>x.status==='PASS').length,failed:results.filter(x=>x.status==='FAIL').length,
 negative:results.filter(x=>x.negative).length,liveApiRequests:0,paidExecutions:0,cartCommits:0,networkAttempts:denied.count,credentialsRead:0,liveCompatibilityEstablished:false,newPaidLauncher:false};
writeFileSync(join(output,'TEST_RESULTS.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(summary,null,2));process.exitCode=summary.failed?1:0;
