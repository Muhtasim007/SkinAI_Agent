import {createHash,verify,type KeyObject} from 'node:crypto';
export const RUNTIME='26a3397162c204660792f171699498861e317bd9c859ff042f890e1bf2a032cf';
export const ENDPOINT='https://api.openai.com/v1/responses';
export const PROMPT='Reply with exactly SKINAGENT_CANARY_OK. Do not call tools or perform actions.';
export const canonical=(v:unknown):string=>JSON.stringify(v,(_,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a<b?-1:a>b?1:0)):x);
export const digest=(v:unknown)=>createHash('sha256').update(canonical(v)).digest('hex');
export const bytesHash=(v:Uint8Array)=>createHash('sha256').update(v).digest('hex');
export function requireValue(v:unknown,code:string):asserts v {if(!v)throw Error(code);}
export const hashString=(v:unknown)=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
export interface Configuration {
 version:'DETACHED_V1'; mode:'DEVELOPMENT_OFFLINE'|'LIVE_CANARY'; endpoint:string; method:'POST';
 model:string; expectedModel:string; maxInputTokens:number; maxOutputTokens:number; maxRequestBytes:number;
 maxBodyBytes:number; timeoutMs:number; financialCeilingUsd:number; inputUsdPerMillion:number; outputUsdPerMillion:number;
 maxRequests:1; sourceAcceptanceRef:string; securityAcceptanceRef:string; modelEvidenceRef:string; priceEvidenceRef:string;
 tokenizerEvidenceRef:string; payloadSha256:string; runtimeSha256:typeof RUNTIME; adapterSha256:string;
}
export interface Permit {version:'DETACHED_AUTH_V1'; domain:'SYNTHETIC_TEST_AUTHORITY'|'ACCOUNTABLE_LIVE_AUTHORITY'; authorizationId:string;
 configurationSha256:string; payloadSha256:string; issuedAt:string; expiresAt:string; maxRequests:1; signature:string;}
export type Origin='INJECTED_FAKE_HTTP'|'REAL_PROVIDER_HTTP';
export interface Reply {status:number;requestId:string|null;contentEncoding:string|null;contentType:string|null;body:AsyncIterable<Uint8Array>;}
export interface Transport {readonly origin:Origin; send(bytes:Uint8Array,signal:AbortSignal):Promise<Reply>;}
export interface Trust {publicKey:KeyObject;domain:Permit['domain'];}
export function validateGate(raw:unknown,permit:Permit|undefined,payload:Uint8Array,trust:Trust,now=Date.now()):Configuration {
 const c=structuredClone(raw) as Configuration;
 requireValue(c&&typeof c==='object','CONFIGURATION_REQUIRED');
 const fields=['version','mode','endpoint','method','model','expectedModel','maxInputTokens','maxOutputTokens','maxRequestBytes','maxBodyBytes','timeoutMs','financialCeilingUsd','inputUsdPerMillion','outputUsdPerMillion','maxRequests','sourceAcceptanceRef','securityAcceptanceRef','modelEvidenceRef','priceEvidenceRef','tokenizerEvidenceRef','payloadSha256','runtimeSha256','adapterSha256'];
 requireValue(Object.keys(c).length===fields.length&&Object.keys(c).every(k=>fields.includes(k)),'CONFIGURATION_FIELDS');
 requireValue(c.endpoint===ENDPOINT&&c.method==='POST','ENDPOINT_NOT_ALLOWED');
 requireValue(c.version==='DETACHED_V1'&&c.runtimeSha256===RUNTIME&&['DEVELOPMENT_OFFLINE','LIVE_CANARY'].includes(c.mode),'CONFIGURATION_BINDING');
 requireValue(typeof c.model==='string'&&/^[A-Za-z0-9_.:-]{1,256}$/.test(c.model)&&!/^sk-/i.test(c.model)&&c.model===c.expectedModel,'MODEL_REQUIRED');
 for(const key of ['maxInputTokens','maxOutputTokens','maxRequestBytes','maxBodyBytes','timeoutMs'] as const)requireValue(Number.isSafeInteger(c[key])&&c[key]>0,'POSITIVE_LIMIT_REQUIRED');
 requireValue(c.maxBodyBytes<=200000&&c.maxRequestBytes<=262144&&c.maxRequests===1,'RESOURCE_POLICY');
 requireValue(Number.isFinite(c.financialCeilingUsd)&&c.financialCeilingUsd>0,'FINANCIAL_CEILING_REQUIRED');
 for(const rate of [c.inputUsdPerMillion,c.outputUsdPerMillion])requireValue(typeof rate==='number'&&Number.isFinite(rate)&&rate>=0,'PRICING_REQUIRED');
 for(const key of ['sourceAcceptanceRef','securityAcceptanceRef','modelEvidenceRef','priceEvidenceRef','tokenizerEvidenceRef'] as const)requireValue(hashString(c[key]),'AUTHORITY_EVIDENCE_REQUIRED');
 requireValue(hashString(c.payloadSha256)&&bytesHash(payload)===c.payloadSha256&&payload.byteLength<=c.maxRequestBytes,'PAYLOAD_BINDING');
 const request=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(payload));
 requireValue(digest(request)===digest({model:c.model,input:[{role:'user',content:PROMPT}],tools:[],reasoning:{effort:'medium'},max_output_tokens:c.maxOutputTokens,store:false,parallel_tool_calls:false,service_tier:'default'}),'REQUEST_POLICY');
 requireValue((c.maxInputTokens*c.inputUsdPerMillion+c.maxOutputTokens*c.outputUsdPerMillion)/1e6<=c.financialCeilingUsd,'RESERVATION_EXCEEDS_CEILING');
 requireValue(permit&&permit.version==='DETACHED_AUTH_V1'&&permit.maxRequests===1,'AUTHORIZATION_REQUIRED');
 requireValue(permit.domain===trust.domain&&permit.domain===(c.mode==='LIVE_CANARY'?'ACCOUNTABLE_LIVE_AUTHORITY':'SYNTHETIC_TEST_AUTHORITY'),'AUTHORITY_DOMAIN');
 requireValue(/^[a-zA-Z0-9_-]{1,80}$/.test(permit.authorizationId),'AUTHORIZATION_ID');
 requireValue(Number.isFinite(Date.parse(permit.issuedAt))&&Date.parse(permit.issuedAt)<=now&&Number.isFinite(Date.parse(permit.expiresAt))&&Date.parse(permit.expiresAt)>now,'AUTHORIZATION_EXPIRED_OR_INVALID');
 requireValue(permit.configurationSha256===digest(c)&&permit.payloadSha256===c.payloadSha256,'AUTHORIZATION_BINDING');
 const {signature,...signed}=permit;
 requireValue(typeof signature==='string'&&verify(null,Buffer.from(canonical(signed)),trust.publicKey,Buffer.from(signature,'base64')),'AUTHORIZATION_SIGNATURE');
 return Object.freeze(c);
}
