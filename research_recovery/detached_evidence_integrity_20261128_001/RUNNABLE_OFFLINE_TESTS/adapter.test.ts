import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,randomUUID} from 'node:crypto';
import {mkdirSync,writeFileSync,readFileSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {executeOnce} from '../adapter/src/adapter';
import {canonical,digest,bytesHash,RUNTIME,ENDPOINT,PROMPT,type Configuration,type Permit,type Transport,type Reply} from '../adapter/src/contracts';
import {verifyAdapterSources} from '../adapter/src/source_binding';
import {eventSchema,verifyEvents,verifySignedEvidence,Journal} from '../adapter/src/evidence';
import {DisabledLiveHttpsTransport} from '../adapter/src/live_https';
const out=resolve(Bun.argv[2]);const state=resolve(Bun.argv[3]);mkdirSync(state,{recursive:true});
const {publicKey,privateKey}=generateKeyPairSync('ed25519');
const trust={publicKey,domain:'SYNTHETIC_TEST_AUTHORITY' as const};
const source=verifyAdapterSources();
const wait=(n:number)=>new Promise(r=>setTimeout(r,n));
const syntheticSecret=randomUUID()+randomUUID(),opaque=randomUUID()+randomUUID();
function setup(){
 const c:Configuration={version:'DETACHED_V1',mode:'DEVELOPMENT_OFFLINE',endpoint:ENDPOINT,method:'POST',model:'gpt-offline-contract',expectedModel:'gpt-offline-contract',maxInputTokens:1000,maxOutputTokens:128,maxRequestBytes:4096,maxBodyBytes:20000,timeoutMs:100,financialCeilingUsd:1,inputUsdPerMillion:1,outputUsdPerMillion:2,maxRequests:1,sourceAcceptanceRef:digest('SYNTHETIC SOURCE TEST'),securityAcceptanceRef:digest('SYNTHETIC SECURITY TEST'),modelEvidenceRef:digest('SYNTHETIC MODEL'),priceEvidenceRef:digest('SYNTHETIC PRICE'),tokenizerEvidenceRef:digest('SYNTHETIC INPUT BOUND'),payloadSha256:'',runtimeSha256:RUNTIME,adapterSha256:source};
 const payload=Buffer.from(canonical({model:c.model,input:[{role:'user',content:PROMPT}],tools:[],reasoning:{effort:'medium'},max_output_tokens:c.maxOutputTokens,store:false,parallel_tool_calls:false,service_tier:'default'}));c.payloadSha256=bytesHash(payload);
 const signed={version:'DETACHED_AUTH_V1' as const,domain:'SYNTHETIC_TEST_AUTHORITY' as const,authorizationId:randomUUID(),configurationSha256:digest(c),payloadSha256:c.payloadSha256,issuedAt:new Date(Date.now()-1000).toISOString(),expiresAt:new Date(Date.now()+60000).toISOString(),maxRequests:1 as const};
 const permit:Permit={...signed,signature:sign(null,Buffer.from(canonical(signed)),privateKey).toString('base64')};
 let calls=0;
 const transport:Transport={origin:'INJECTED_FAKE_HTTP',send:async()=>{calls++;return reply(body());}};
 return {configuration:c,permit,payload,trust,transport,latchRoot:state,signal:new AbortController().signal,calls:()=>calls};
}
function body():any{return {id:'resp_fixture',model:'gpt-offline-contract',status:'completed',usage:{input_tokens:30,output_tokens:9,total_tokens:39},output:[{type:'message',role:'assistant',content:[{type:'output_text',text:'SKINAGENT_CANARY_OK'}]}]};}
function reply(raw:any,options:Partial<Reply>={}):Reply{return {status:200,requestId:'req_fixture',contentEncoding:null,contentType:'application/json',body:(async function*(){yield new TextEncoder().encode(JSON.stringify(raw));})(),...options};}
function fake(send:Transport['send']):Transport{return {origin:'INJECTED_FAKE_HTTP',send};}
async function run(input:ReturnType<typeof setup>){const r=await executeOnce(input);verifySignedEvidence(r.events,r.context,{permit:input.permit,payload:input.payload,trust});return r;}
const rows:any[]=[];
async function test(name:string,fn:()=>Promise<unknown>|unknown){const start=performance.now();try{await fn();rows.push({name,status:'PASS',elapsedMs:performance.now()-start});}catch(e){rows.push({name,status:'FAIL',error:e instanceof Error?e.name:'unknown',assertion:e instanceof assert.AssertionError?e.message:'see sanitized failure category',elapsedMs:performance.now()-start});}}
await test('valid capture, signed evidence, local replay and nullable billing',async()=>{
 const s=setup(),r=await run(s);assert.equal(r.events.at(-1)!.outcome,'COMPATIBLE_WITHIN_TESTED_REQUEST');assert.equal(s.calls(),1);assert.equal(r.events.at(-1)!.actualBillingUsd,null);assert.equal(r.events.at(-1)!.controllerRelease,'NOT_RUN');
 writeFileSync(join(out,'valid-trace.json'),JSON.stringify({events:r.events,context:r.context,localDiagnostic:r.localDiagnostic},null,2));
});
for(const [name,change]of [
 ['wrong endpoint',(s:any)=>s.configuration.endpoint='https://example.invalid/v1/responses'],
 ['URL ambiguity',(s:any)=>s.configuration.endpoint='https://api.openai.com:443/v1/responses?x=1'],
 ['missing model',(s:any)=>s.configuration.model=null],['missing cost cap',(s:any)=>s.configuration.financialCeilingUsd=null],
 ['missing authorization',(s:any)=>s.permit=undefined],['expired authorization',(s:any)=>s.permit.expiresAt=new Date(0).toISOString()],
 ['invalid signature',(s:any)=>s.permit.signature=Buffer.from(syntheticSecret).toString('base64')],
 ['configuration mismatch',(s:any)=>s.configuration.timeoutMs=11],['payload mismatch',(s:any)=>s.payload=Buffer.from('{}')],
 ['unknown secret input field',(s:any)=>s.configuration.secret=syntheticSecret]
] as [string,(s:any)=>void][]){await test('gate '+name,async()=>{const s=setup();change(s);const r=await executeOnce(s);assert.equal(s.calls(),0);assert.equal(r.events.at(-1)!.dispatchState,'NOT_DISPATCHED');assert.equal(r.events.at(-1)!.expectedModel,null);assert(!JSON.stringify(r).includes(syntheticSecret));verifyEvents(r.events,r.context);});}
await test('already aborted before dispatch',async()=>{const s=setup(),a=new AbortController();a.abort();s.signal=a.signal;const r=await run(s);assert.equal(s.calls(),0);assert.equal(r.events.at(-1)!.dispatchState,'NOT_DISPATCHED');});
await test('concurrent contenders and restart share durable one-attempt latch',async()=>{const s=setup();const results=await Promise.all([run(s),run(s)]);assert.equal(s.calls(),1);assert.equal(results.filter(r=>r.events.at(-1)!.attempts===1).length,1);await run(s);assert.equal(s.calls(),1);assert(readdirSync(join(state,s.permit.authorizationId)).includes('attempt.json'));});
await test('uncertain attempt cannot restart',async()=>{const s=setup();let n=0;s.transport=fake(async()=>{n++;throw Error(syntheticSecret);});const r=await run(s);assert.equal(r.events.at(-1)!.outcome,'UNKNOWN_DISPATCH_STATE');await run(s);assert.equal(n,1);assert(!JSON.stringify(r).includes(syntheticSecret));});
for(const mode of ['headers_late','body_late'] as const){await test('late settlement '+mode,async()=>{
 const s=setup();let deliver!:()=>void,settled=false;
 const deferred=new Promise<void>(resolve=>deliver=resolve);
 s.transport=fake(async()=>{
  if(mode==='headers_late'){await deferred;settled=true;return reply(body());}
  return reply(body(),{body:(async function*(){await deferred;settled=true;yield Buffer.from(JSON.stringify(body()));})()});
 });
 const r=await run(s),before=JSON.stringify(r),files=readdirSync(join(state,s.permit.authorizationId)).map(n=>[n,bytesHash(readFileSync(join(state,s.permit.authorizationId,n)))]);
 assert.equal(r.events.at(-1)!.outcome,mode==='headers_late'?'UNKNOWN_DISPATCH_STATE':'INCONCLUSIVE');
 deliver();await wait(25);assert(settled);assert.equal(JSON.stringify(r),before);assert.deepEqual(readdirSync(join(state,s.permit.authorizationId)).map(n=>[n,bytesHash(readFileSync(join(state,s.permit.authorizationId,n)))]),files);
 writeFileSync(join(out,mode+'.json'),JSON.stringify({events:r.events,settled,unchanged:true},null,2));
 });}
await test('acknowledged body failure preserves headers',async()=>{const s=setup();s.transport=fake(async()=>reply(body(),{body:(async function*(){yield Buffer.from('{');throw Error(syntheticSecret);})()}));const r=await run(s);assert.equal(r.events.at(-1)!.dispatchState,'DISPATCHED_ACKNOWLEDGED');assert.equal(r.events.at(-1)!.bodyComplete,false);});
for(const [name,raw,options]of [
 ['redirect',body(),{status:302}],['oversize',body(),{body:(async function*(){yield new Uint8Array(20001);})()}],
 ['invalid UTF8',body(),{body:(async function*(){yield Uint8Array.from([255]);})()}],
 ['gzip response denied before decompression',body(),{contentEncoding:'gzip',body:(async function*(){throw Error('must not consume');})()}],
 ['unknown encoding',body(),{contentEncoding:'br'}],['wrong content type',body(),{contentType:'text/html'}],
] as [string,any,Partial<Reply>][]){await test(name,async()=>{const s=setup();s.transport=fake(async()=>reply(raw,options));const r=await run(s);assert.equal(r.events.at(-1)!.outcome,'INCONCLUSIVE');assert.equal(r.events.at(-1)!.bodyComplete,false);});}
await test('malformed JSON is complete body but no JSON receipt',async()=>{const s=setup();s.transport=fake(async()=>reply(null,{body:(async function*(){yield Buffer.from('{');})()}));const r=await run(s);assert.equal(r.events.at(-1)!.bodyComplete,true);assert.equal(r.events.at(-1)!.jsonReceived,false);assert.equal(r.events.at(-1)!.outcome,'INCONCLUSIVE');});
for(const [name,change,outcome]of [
 ['model mismatch',(v:any)=>v.model='gpt-other','INCOMPATIBLE'],
 ['missing usage',(v:any)=>delete v.usage,'INCONCLUSIVE'],
 ['bad usage sum',(v:any)=>v.usage.total_tokens=900,'INCOMPATIBLE'],
 ['token cap',(v:any)=>v.usage.input_tokens=1001,'INCOMPATIBLE'],
 ['tool call',(v:any)=>v.output=[{type:'function_call',name:'product_search',call_id:'call_fixture',arguments:'{"query":"x"}'}],'INCOMPATIBLE'],
 ['incomplete response',(v:any)=>v.status='incomplete','INCONCLUSIVE']
] as [string,(v:any)=>void,string][]){await test(name,async()=>{const s=setup(),v=body();change(v);s.transport=fake(async()=>reply(v));const r=await run(s);assert.equal(r.events.at(-1)!.outcome,outcome);assert.equal(r.events.at(-1)!.release,'HELD');});}
await test('opaque reasoning stays out of event chain and persisted records',async()=>{const s=setup(),v=body();v.output.unshift({type:'reasoning',encrypted_content:opaque});s.transport=fake(async()=>reply(v));const r=await run(s);assert.equal(r.events.at(-1)!.validation,'VALIDATED');assert(!JSON.stringify(r).includes(opaque));for(const n of readdirSync(join(state,s.permit.authorizationId)))assert(!readFileSync(join(state,s.permit.authorizationId,n),'utf8').includes(opaque));});
await test('HTTPS entry is disabled even with an injected credential callback',async()=>{let credentials=0;const t=new DisabledLiveHttpsTransport(async()=>{credentials++;return syntheticSecret;});await assert.rejects(t.send(new Uint8Array(),new AbortController().signal),/LIVE_DISPATCH_DISABLED/);assert.equal(credentials,0);});
await test('replay cannot invoke transport again',async()=>{const s=setup();await run(s);assert.equal(s.calls(),1);});
await test('chain corruption and rehashed semantic tampering fail',async()=>{
 const s=setup(),r=await run(s);
 const corrupt=structuredClone(r.events);corrupt[1].expectedModel='gpt-substitution';assert.throws(()=>verifyEvents(corrupt,r.context));
 for(const mutation of [(e:any)=>e.observedModel='gpt-wrong',(e:any)=>e.usage.totalTokens=1,(e:any)=>e.controllerRelease='MODEL_DERIVED_RELEASE',(e:any)=>e.actualBillingUsd=0,(e:any)=>e.bodyComplete=false]){
  const events=structuredClone(r.events);mutation(events.at(-1));const last=events.at(-1)!;const {eventSha256,...rest}=last;last.eventSha256=digest(rest);assert.throws(()=>verifyEvents(events,r.context));
 }
 assert.throws(()=>verifyEvents([...r.events,r.events.at(-1)!],r.context));
 const j=new Journal(source);j.add('TERMINAL',{terminal:true,outcome:'INCONCLUSIVE'});assert.throws(()=>j.add('ACK'),/TERMINAL_IMMUTABLE/);
});
await test('signed evidence rejects fabricated authority context',async()=>{const s=setup(),r=await run(s);assert.throws(()=>verifySignedEvidence(r.events,r.context,{permit:{...s.permit,signature:'invalid'},payload:s.payload,trust}));});
await test('disabled HTTPS object exposes no alternate network method',()=>{
 const transport=new DisabledLiveHttpsTransport(async()=>syntheticSecret);
 assert.equal(typeof (transport as any).requestOnce,'undefined');
});
await test('incremental UTF8 and BOM retain exact captured byte binding',async()=>{
 const s=setup(),raw=body();raw.output[0].content[0].text='é';
 const bytes=Buffer.concat([Buffer.from([239,187,191]),Buffer.from(JSON.stringify(raw))]);
 s.transport=fake(async()=>reply(raw,{body:(async function*(){for(const byte of bytes)yield Uint8Array.from([byte]);})()}));
 const r=await run(s);writeFileSync(join(out,'utf8-debug.json'),JSON.stringify(r,null,2));assert.equal(r.events.at(-1)!.outcome,'COMPATIBLE_WITHIN_TESTED_REQUEST');assert.equal(r.events.at(-1)!.bodyBytes,bytes.length);
});
const results={mode:'DEVELOPMENT_OFFLINE',tests:rows,total:rows.length,passed:rows.filter(r=>r.status==='PASS').length,failed:rows.filter(r=>r.status==='FAIL').length,providerRequests:0,credentialsAccessed:0,realCommerceOperations:0};
writeFileSync(join(out,'ADAPTER_TEST_RESULTS.json'),JSON.stringify(results,null,2));writeFileSync(join(out,'schema.json'),JSON.stringify(eventSchema,null,2));console.log(JSON.stringify(results,null,2));process.exitCode=results.failed?1:0;
