import assert from 'node:assert/strict';
import {attestLocalCapture,verifyLocalCaptureAttestation} from '../adapter/src/attestation';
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
const defects:[string,(r:any,s:any)=>void][]=[
 ['origin mismatch',(r)=>{r.context.origin='REAL_PROVIDER_HTTP';for(const e of r.events)if(e.attempts)e.origin='REAL_PROVIDER_HTTP';}],
 ['terminal HTTP rewrite',(r)=>{r.events.at(-1).httpStatus=201;}],
 ['terminal response ID rewrite',(r)=>{r.events.at(-1).responseId='resp_substituted';}],
 ['terminal usage and cost rewrite',(r,s)=>{r.events.at(-1).usage.outputTokens++;r.events.at(-1).usage.totalTokens++;r.events.at(-1).estimatedCostUsd=(r.events.at(-1).usage.inputTokens*s.configuration.inputUsdPerMillion+r.events.at(-1).usage.outputTokens*s.configuration.outputUsdPerMillion)/1e6;}],
 ['dispatch after expiry',(r,s)=>{for(const e of r.events)if(e.phase==='DISPATCH')e.observedAt=new Date(Date.parse(s.permit.expiresAt)+1).toISOString();}]
];
function rehash(events:any[]){let previous=null;for(const e of events){e.previous=previous;const {eventSha256,...rest}=e;e.eventSha256=digest(rest);previous=e.eventSha256;}}
for(const [name,mutate]of defects){await test(name,async()=>{
 const s=setup(),baseline=await run(s);verifySignedEvidence(baseline.events,baseline.context,{permit:s.permit,payload:s.payload,trust});
 const r=JSON.parse(JSON.stringify(baseline));mutate(r,s);rehash(r.events);
 assert.throws(()=>verifySignedEvidence(r.events,r.context,{permit:s.permit,payload:s.payload,trust}),'Tampered trace was accepted');
});}
for(const [name,mutate]of [
 ['terminal request ID',(r:any)=>{r.events.at(-1).requestId='req_rewritten';r.events.at(-1).captureBinding=digest({payloadSha256:r.context.configuration.payloadSha256,projectionSha256:r.events.at(-1).projectionSha256,runtimeSha256:RUNTIME,bodyBytes:r.events.at(-1).bodyBytes,requestId:'req_rewritten'});}],
 ['terminal byte count',(r:any)=>r.events.at(-1).bodyBytes++],
 ['usage before validation',(r:any)=>r.events.find((e:any)=>e.phase==='BODY').usage={inputTokens:1,outputTokens:1,totalTokens:2}],
 ['backdated observation',(r:any)=>r.events.at(-1).observedAt='2000-01-01T00:00:00.000Z'],
 ['elapsed/wall mismatch',(r:any)=>r.events.at(-1).elapsedMs+=1000],
 ['fabricated billing',(r:any)=>r.events.at(-1).actualBillingUsd=0],
 ['event after terminal',(r:any)=>r.events.push({...r.events.at(-1),phase:'ACK'})]
] as [string,(r:any)=>void][]){await test(name,async()=>{
 const s=setup(),baseline=await run(s),r=JSON.parse(JSON.stringify(baseline));mutate(r);rehash(r.events);
 assert.throws(()=>verifySignedEvidence(r.events,r.context,{permit:s.permit,payload:s.payload,trust}));
});}
await test('execution journal rejects phase-inappropriate rewrite',()=>{
 const journal=new Journal(source);journal.add('GATED',{expectedModel:'gpt-fixture'});
 assert.throws(()=>journal.add('TERMINAL',{terminal:true,outcome:'INCONCLUSIVE',httpStatus:201}));
 journal.add('TERMINAL',{terminal:true,outcome:'INCONCLUSIVE'});
 assert.throws(()=>journal.add('ACK',{httpStatus:200}));
});
await test('trusted local attestation anchors chain but supplies no provider signature',async()=>{
 const s=setup(),r=await run(s),keys=generateKeyPairSync('ed25519'),challenge=digest(randomUUID());
 const authority={permit:s.permit,payload:s.payload,trust};
 const anchor=attestLocalCapture(r.events,r.context,authority,challenge,keys.privateKey);
 assert.deepEqual(verifyLocalCaptureAttestation(anchor,r.events,r.context,authority,challenge,keys.publicKey),{locallyAttested:true,providerAuthenticated:false,responseBytesCommitted:false});
 assert.throws(()=>verifyLocalCaptureAttestation(anchor,r.events,r.context,authority,digest('wrong challenge'),keys.publicKey));
 const other=generateKeyPairSync('ed25519');assert.throws(()=>verifyLocalCaptureAttestation(anchor,r.events,r.context,authority,challenge,other.publicKey));
 writeFileSync(join(out,'LOCAL_ATTESTATION_EXAMPLE.json'),JSON.stringify({anchor,recorderPublicKey:keys.publicKey.export({type:'spki',format:'pem'}),scope:'SYNTHETIC_RECORDER_KEY_NOT_HUMAN_ACCEPTANCE'},null,2));
});
const results={tests:rows,total:rows.length,passed:rows.filter(r=>r.status==='PASS').length,failed:rows.filter(r=>r.status==='FAIL').length};
writeFileSync(join(out,'TARGETED_RESULTS.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));process.exitCode=results.failed?1:0;
