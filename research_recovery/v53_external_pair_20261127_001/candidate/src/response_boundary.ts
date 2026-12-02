/** V5.3 DEVELOPMENT_OFFLINE. No fetch, credentials, environment or live launcher.
 * Provider top-level metadata is projected away, never made into authority.
 */
import {createHash} from 'node:crypto';
import {hash} from '../synthetic_core_candidate/runtime/src/maintained/records';
// @ts-ignore -- immutable source pin; no provider activity on import.
import {validateToolArgs,COMMON_TOOL_REGISTRY} from '../synthetic_core_candidate/upstream_wire/upstream_pinned/wire_contract.mjs';

type Json=any;
export type Limits={expectedModel:string;maxBodyBytes:number;maxInputTokens:number;maxOutputTokens:number;maxCalls:number;timeoutMs:number};
export type HttpReply={status:number;requestId:string|null;body:ReadableStream<Uint8Array>|null};
export type FakeHttp=(request:unknown,signal:AbortSignal)=>Promise<HttpReply>;
type Evidence={mode:'DEVELOPMENT_OFFLINE';domain:'INJECTED_FAKE_HTTP';dispatchState:'NOT_DISPATCHED'|'DISPATCHED_UNKNOWN'|'DISPATCHED_ACKNOWLEDGED';
 httpAcknowledgement:'NOT_RECEIVED'|'RECEIVED';jsonReceipt:'NOT_RECEIVED'|'RECEIVED';modelValidation:'NOT_ATTEMPTED'|'HELD'|'VALIDATED';
 controllerRelease:'NOT_REACHED'|'HELD'|'MODEL_DERIVED_RELEASE'|'LOCAL_FAILURE_MESSAGE'|'LOCAL_CONTROLLER_RELEASE';
 httpStatus:number|null;requestId:string|null;responseId:string|null;requestedModel:string|null;returnedModel:string|null;
 usage:{inputTokens:number;outputTokens:number}|null;partialUsage:{inputTokens:number|null;outputTokens:number|null}|null;
 shapeSha256:string|null;publicProjectionSha256:string|null;topLevelFields:{name:string;type:string}[];
 attemptedTools:{name:string;type:string}[];reasonCode:string|null;invoiceUsd:null;realProviderRequests:0;metadataAuthoritative:false};
const failures=new WeakMap<object,Evidence>();
export class BoundaryFailure extends Error{
 readonly code:string;
 constructor(code:string,evidence:Evidence){super(code);this.code=code;failures.set(this,structuredClone(evidence));}
}
export const recognizeBoundaryFailure=(e:unknown):Evidence|null=>e instanceof BoundaryFailure?structuredClone(failures.get(e)??null):null;
const plain=(x:any)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const own=(x:any,k:string)=>Object.prototype.hasOwnProperty.call(x,k);
const digest=(x:any)=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
function assert(v:unknown,code:string):asserts v{if(!v)throw Error(code);}
const id=(x:unknown)=>typeof x==='string'&&/^[A-Za-z0-9_.:-]{1,256}$/.test(x)&&!/^sk-/i.test(x)?x:null;
const counter=(x:unknown)=>Number.isSafeInteger(x)&&Number(x)>=0?Number(x):null;
const type=(x:any)=>x===null?'null':Array.isArray(x)?'array':typeof x;
const secret=/(?:\bsk-[A-Za-z0-9_-]{8,}|Bearer\s+\S+|(?:api[_-]?key|authorization|password)\s*[:=])/i;
function keys(x:any,allowed:string[],code:string){assert(plain(x),code);assert(Object.keys(x).every(k=>allowed.includes(k)),code);}
function bounded(x:any,maxBytes=8192){
 let nodes=0;
 const walk=(v:any,depth:number)=>{
  assert(++nodes<=256&&depth<=6,'METADATA_RESOURCE_BOUND');
  if(v===null||typeof v==='boolean')return;
  if(typeof v==='number'){assert(Number.isFinite(v),'METADATA_NONFINITE');return;}
  if(typeof v==='string'){assert(v.length<=4096,'METADATA_STRING_BOUND');return;}
  if(Array.isArray(v)){assert(v.length<=64,'METADATA_ARRAY_BOUND');for(const a of v)walk(a,depth+1);return;}
  assert(plain(v)&&Object.keys(v).length<=64,'METADATA_OBJECT_BOUND');
  for(const [k,a]of Object.entries(v)){assert(/^[A-Za-z][A-Za-z0-9_.-]{0,79}$/.test(k)&&!['constructor','prototype'].includes(k),'METADATA_KEY_BOUND');walk(a,depth+1);}
 };
 walk(x,0);assert(Buffer.byteLength(JSON.stringify(x))<=maxBytes,'METADATA_BYTE_BOUND');
}
const activityKey=/(?:tool|search|browse|browser|function|execution|execute|computer|mcp|image_gen|code_interpreter)/i;
const authorityKey=/(?:authorized|authorization|permissions?|consent|approval|session|spend[_-]?(?:cap|limit)|budget|credential|api[_-]?key)/i;
function neutralActivity(v:any):boolean{
 if(v===null||v===false||v===0)return true;
 if(plain(v))return Object.values(v).every(neutralActivity);
 if(Array.isArray(v))return v.length===0;
 return false;
}
function inspectSupplement(key:string,value:any){
 bounded(value);
 const walk=(k:string,v:any)=>{
  if(authorityKey.test(k)&&v!==null&&v!==false)throw Error('METADATA_AUTHORITY_CONFLICT');
  if((activityKey.test(k)||/(?:^|_)(?:call|calls|action|actions)$/i.test(k))&&!neutralActivity(v))throw Error('METADATA_TOOL_ACTIVITY_UNVERIFIED');
  if(typeof v==='string'&&/(?:web_search|browser_call|computer_call|mcp_call|code_interpreter|function_call|image_generation)/i.test(v))throw Error('METADATA_TOOL_ACTIVITY_UNVERIFIED');
  if(plain(v))for(const [child,a]of Object.entries(v))walk(child,a);
  if(Array.isArray(v))for(const a of v)walk(k,a);
 };
 walk(key,value);
}
const policyKeys=new Set(['id','model','status','output','usage','error','incomplete_details','service_tier','parallel_tool_calls','store',
 'reasoning','temperature','top_p','max_output_tokens','tools','tool_choice','instructions','input','previous_response_id',
 'background','conversation','prompt','context_management','frequency_penalty','presence_penalty','output_text','max_tool_calls','moderation']);

/** Selective, strict projection. No untrusted object spread enters the DTO. */
function project(raw:any,request:any,limits:Limits){
 assert(plain(raw),'RESPONSE_NOT_OBJECT');
 assert(raw.status==='completed','RESPONSE_STATUS_NOT_COMPLETED');
 assert(id(raw.id),'RESPONSE_ID_INVALID');assert(raw.model===limits.expectedModel,'RETURNED_MODEL_MISMATCH');
 assert(raw.error===undefined||raw.error===null,'RESPONSE_ERROR_CONFLICT');
 assert(raw.incomplete_details===undefined||raw.incomplete_details===null,'INCOMPLETE_DETAILS_CONFLICT');
 for(const [k,expected]of Object.entries({store:false,parallel_tool_calls:false,service_tier:'default'}))
  assert(!own(raw,k)||raw[k]===expected,'RETURNED_SETTINGS_CONFLICT');
 for(const k of ['temperature','top_p','previous_response_id','conversation','prompt','context_management','moderation'])
  assert(!own(raw,k)||raw[k]===null,'RETURNED_POLICY_CONFLICT');
 assert(!own(raw,'background')||raw.background===null||raw.background===false,'RETURNED_POLICY_CONFLICT');
 for(const k of ['frequency_penalty','presence_penalty'])assert(!own(raw,k)||raw[k]===null||raw[k]===0,'RETURNED_POLICY_CONFLICT');
 if(own(raw,'max_output_tokens'))assert(Number.isSafeInteger(raw.max_output_tokens)&&raw.max_output_tokens<=request.max_output_tokens&&raw.max_output_tokens>0,'RETURNED_RESOURCE_CONFLICT');
 if(own(raw,'max_tool_calls'))assert(raw.max_tool_calls===null||raw.max_tool_calls===0,'UNPLANNED_BUILTIN_TOOL_LIMIT');
 if(own(raw,'reasoning')){keys(raw.reasoning,['effort','summary'],'REASONING_SETTINGS_INVALID');assert(raw.reasoning.effort==='medium','REASONING_SETTINGS_CONFLICT');}
 for(const k of ['instructions','input','tool_choice'])if(own(raw,k))assert(JSON.stringify(raw[k])===JSON.stringify(request[k]),'RETURNED_CONTEXT_CONFLICT');
 if(own(raw,'tools'))assert(JSON.stringify(raw.tools)===JSON.stringify(request.tools??[]),'RETURNED_TOOL_REGISTRY_CONFLICT');
 keys(raw.usage,['input_tokens','output_tokens','total_tokens','input_tokens_details','output_tokens_details'],'USAGE_MISSING_OR_INVALID');
 const u=raw.usage,input=counter(u.input_tokens),output=counter(u.output_tokens);
 assert(input!==null&&output!==null,'USAGE_MISSING_OR_INVALID');
 assert(input<=limits.maxInputTokens&&output<=limits.maxOutputTokens&&output<=request.max_output_tokens,'USAGE_RESOURCE_BOUND');
 if(own(u,'total_tokens'))assert(counter(u.total_tokens)!==null&&u.total_tokens===input+output,'USAGE_SUM_INVALID');
 for(const [field,sub,total]of [['input_tokens_details','cached_tokens',input],['output_tokens_details','reasoning_tokens',output]] as const){
  if(own(u,field)){keys(u[field],[sub],'USAGE_DETAILS_INVALID');assert(counter(u[field][sub])!==null&&u[field][sub]<=total,'USAGE_DETAILS_INVALID');}
 }
 assert(Array.isArray(raw.output)&&raw.output.length>0&&raw.output.length<=32,'OUTPUT_ITEMS_INVALID');
 const visible=new Set((request.tools??[]).map((t:any)=>t.name)),out:any[]=[],publicOutput:any[]=[],calls:any[]=[],texts:string[]=[];
 for(const item of raw.output){
  assert(plain(item),'OUTPUT_ITEM_INVALID');
  if(item.type==='reasoning'){
   keys(item,['type','id','status','summary','encrypted_content'],'REASONING_ITEM_INVALID');
   assert(!own(item,'id')||id(item.id),'OUTPUT_ID_INVALID');assert(!own(item,'status')||item.status==='completed','OUTPUT_STATUS_INVALID');
   if(own(item,'summary')){assert(Array.isArray(item.summary)&&item.summary.length<=32,'REASONING_SUMMARY_INVALID');
    for(const part of item.summary){keys(part,['type','text'],'REASONING_SUMMARY_INVALID');assert(part.type==='summary_text'&&typeof part.text==='string'&&part.text.length<=20000,'REASONING_SUMMARY_INVALID');}}
   assert(typeof item.encrypted_content==='string'&&item.encrypted_content.length>0&&item.encrypted_content.length<=65536,'OPAQUE_CONTINUATION_UNAVAILABLE');
   // Opaque content stays in the transient return only. It is neither hashed
   // nor copied to any diagnostic or public projection.
   out.push({type:'reasoning',...own(item,'id')?{id:item.id}:{},encrypted_content:item.encrypted_content});continue;
  }
  assert(item.type==='message'||item.type==='function_call','UNSUPPORTED_ACTIONABLE_OUTPUT_ITEM');
  assert(!own(item,'id')||id(item.id),'OUTPUT_ID_INVALID');assert(!own(item,'status')||item.status==='completed','OUTPUT_STATUS_INVALID');
  if(item.type==='function_call'){
   keys(item,['type','id','status','name','call_id','arguments'],'FUNCTION_ITEM_INVALID');
   assert(['product_search','cart_add_item'].includes(item.name)&&visible.has(item.name),'FUNCTION_NOT_AUTHORIZED');
   assert(typeof item.call_id==='string'&&/^[A-Za-z0-9_.-]{1,64}$/.test(item.call_id),'FUNCTION_CALL_ID_INVALID');
   assert(typeof item.arguments==='string'&&item.arguments.length<=32768&&!secret.test(item.arguments),'FUNCTION_ARGUMENTS_INVALID');
   let args;try{args=JSON.parse(item.arguments);}catch{throw Error('FUNCTION_ARGUMENTS_INVALID');}
   try{validateToolArgs(item.name,args);}catch{throw Error('FUNCTION_ARGUMENTS_INVALID');}
   const v={type:'function_call',...own(item,'id')?{id:item.id}:{},call_id:item.call_id,name:item.name,arguments:JSON.stringify(args)};
   calls.push(v);out.push(v);publicOutput.push(v);continue;
  }
  keys(item,['type','id','status','role','content'],'MESSAGE_ITEM_INVALID');assert(item.role==='assistant','MESSAGE_ROLE_INVALID');
  assert(Array.isArray(item.content)&&item.content.length>0&&item.content.length<=32,'MESSAGE_CONTENT_INVALID');
  const content=[];
  for(const part of item.content){
   assert(plain(part),'MESSAGE_CONTENT_INVALID');
   if(part.type==='output_text'){
    keys(part,['type','text','annotations','logprobs'],'MESSAGE_CONTENT_INVALID');
    assert(typeof part.text==='string'&&part.text.length<=20000&&!secret.test(part.text),'PUBLIC_TEXT_UNSAFE_OR_OVERSIZE');
    assert(!own(part,'annotations')||Array.isArray(part.annotations)&&part.annotations.length===0,'UNVERIFIED_OUTPUT_ANNOTATION');
    assert(!own(part,'logprobs')||part.logprobs===null||Array.isArray(part.logprobs)&&part.logprobs.length===0,'UNVERIFIED_OUTPUT_LOGPROBS');
    texts.push(part.text);content.push({type:'output_text',text:part.text});
   }else if(part.type==='refusal'){
    keys(part,['type','refusal'],'MESSAGE_CONTENT_INVALID');assert(typeof part.refusal==='string'&&part.refusal.length<=20000&&!secret.test(part.refusal),'PUBLIC_TEXT_UNSAFE_OR_OVERSIZE');
    texts.push(part.refusal);content.push({type:'refusal',refusal:part.refusal});
   }else throw Error('UNSUPPORTED_MESSAGE_CONTENT');
  }
  const v={type:'message',role:'assistant',content};out.push(v);publicOutput.push(v);
 }
 assert(calls.length<=1,'MULTIPLE_OR_DUPLICATE_FUNCTION_CALLS');assert(!(calls.length&&texts.some(t=>t.trim())),'AMBIGUOUS_TEXT_AND_FUNCTION');
 assert(calls.length||texts.length,'NO_VALID_MODEL_OUTPUT');
 if(own(raw,'output_text'))assert(typeof raw.output_text==='string'&&raw.output_text===(texts.length===1?texts[0]:texts.join('\n')),'SUPPLEMENTARY_OUTPUT_TEXT_CONFLICT');
 let metaBytes=0;
 for(const k of Object.keys(raw))if(!policyKeys.has(k)){
  assert(/^[A-Za-z][A-Za-z0-9_.-]{0,79}$/.test(k)&&!secret.test(k)&&!['constructor','prototype'].includes(k),'TOP_LEVEL_KEY_INVALID');
  inspectSupplement(k,raw[k]);metaBytes+=Buffer.byteLength(JSON.stringify(raw[k]));assert(metaBytes<=8192,'METADATA_TOTAL_BYTE_BOUND');
 }
 const usage={input_tokens:input,output_tokens:output,...own(u,'total_tokens')?{total_tokens:u.total_tokens}:{}};
 const response={id:raw.id,model:raw.model,status:'completed',output:out,usage,store:false,parallel_tool_calls:false,service_tier:'default'};
 const publicProjection={...response,output:publicOutput};
 return {response,publicProjectionSha256:digest(publicProjection),omittedFields:Object.keys(raw).filter(k=>!['id','model','status','output','usage','store','parallel_tool_calls','service_tier'].includes(k)).sort(),
  attemptedTools:calls.map(c=>({name:c.name,callId:c.call_id})),opaqueItemsOmittedFromHash:out.length-publicOutput.length};
}

function initial(requestedModel:string|null=null):Evidence{return {mode:'DEVELOPMENT_OFFLINE',domain:'INJECTED_FAKE_HTTP',dispatchState:'NOT_DISPATCHED',httpAcknowledgement:'NOT_RECEIVED',jsonReceipt:'NOT_RECEIVED',modelValidation:'NOT_ATTEMPTED',controllerRelease:'NOT_REACHED',httpStatus:null,requestId:null,responseId:null,requestedModel,returnedModel:null,usage:null,partialUsage:null,shapeSha256:null,publicProjectionSha256:null,topLevelFields:[],attemptedTools:[],reasonCode:null,invoiceUsd:null,realProviderRequests:0,metadataAuthoritative:false};}
async function readBounded(reply:HttpReply,limit:number,signal:AbortSignal){
 assert(reply.body,'HTTP_BODY_ABSENT');const reader=reply.body.getReader(),chunks:Uint8Array[]=[];let size=0;
 const cancel=()=>{void reader.cancel().catch(()=>{});};signal.addEventListener('abort',cancel,{once:true});
 try{while(true){if(signal.aborted)throw Error('BODY_ABORTED');const v=await reader.read();if(v.done)break;
  assert(v.value instanceof Uint8Array,'HTTP_BODY_CHUNK_INVALID');size+=v.value.byteLength;assert(size<=limit,'HTTP_BODY_RESOURCE_BOUND');chunks.push(v.value);}
  assert(!signal.aborted,'BODY_ABORTED');return {text:new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)),bytes:size};
 }finally{signal.removeEventListener('abort',cancel);void reader.cancel().catch(()=>{});}
}
export class ResponseBoundaryV53{
 readonly domain='IMMUTABLE_OFFLINE_CONTROL' as const;
 #evidence:Evidence=initial();#audit:any[]=[];#count=0;#halted=false;#inflight=false;
 #responseIds=new Set<string>();#callIds=new Set<string>();
 readonly limits:Readonly<Limits>;
 constructor(private readonly fakeHttp:FakeHttp,limits:Limits){
  assert(typeof fakeHttp==='function','INJECTED_FAKE_HTTP_REQUIRED');assert(id(limits.expectedModel),'MODEL_POLICY_REQUIRED');
  assert(Object.entries(limits).filter(([k])=>k!=='expectedModel').every(([,v])=>Number.isSafeInteger(v)&&Number(v)>0),'POSITIVE_LIMITS_REQUIRED');
  this.limits=Object.freeze({...limits});
  this.#evidence=initial(limits.expectedModel);
 }
 #record(event:string,details:any={}){this.#audit.push({seq:this.#audit.length+1,event,...details});}
 snapshot(){return structuredClone(this.#evidence);}
 diagnostics(){return {mode:'DEVELOPMENT_OFFLINE',fakeHttpAttempts:this.#count,halted:this.#halted,events:structuredClone(this.#audit),last:this.snapshot(),realProviderRequests:0,invoiceUsd:null};}
 async send(request:any,outer:AbortSignal){
  if(this.#halted||this.#inflight)throw new BoundaryFailure('BOUNDARY_HALTED_OR_CONCURRENT_NO_RETRY',this.#evidence);
  this.#evidence=initial(this.limits.expectedModel);let active=true,timer:ReturnType<typeof setTimeout>|undefined;const controller=new AbortController();let abort=()=>{};
  try{
   assert(!outer.aborted,'NOT_DISPATCHED_ABORTED');assert(this.#count<this.limits.maxCalls,'NOT_DISPATCHED_CALL_CAP');
   assert(plain(request)&&request.model===this.limits.expectedModel&&request.store===false&&request.parallel_tool_calls===false&&request.reasoning?.effort==='medium'&&request.service_tier==='default','REQUEST_POLICY_CONFLICT');
   assert(!own(request,'temperature')&&!own(request,'top_p')&&!own(request,'previous_response_id'),'REQUEST_POLICY_CONFLICT');
   assert(Number.isSafeInteger(request.max_output_tokens)&&request.max_output_tokens>0&&request.max_output_tokens<=this.limits.maxOutputTokens,'REQUEST_RESOURCE_CONFLICT');
   assert(Buffer.byteLength(JSON.stringify(request))<=262144,'REQUEST_BYTE_BOUND');
   assert(Array.isArray(request.input)&&request.input.length>0,'REQUEST_INPUT_REQUIRED');
   const seen=new Set();for(const tool of request.tools??[]){assert(COMMON_TOOL_REGISTRY.some((t:any)=>JSON.stringify(t)===JSON.stringify(tool))&&!seen.has(tool.name),'REQUEST_TOOL_REGISTRY_CONFLICT');seen.add(tool.name);}
   this.#inflight=true;this.#count++;this.#evidence.dispatchState='DISPATCHED_UNKNOWN';this.#record('DISPATCH_POSSIBLE',{attempt:this.#count});
   const work=async()=>{
    const reply=await this.fakeHttp(request,controller.signal);assert(active,'LATE_RESPONSE_IGNORED');
    assert(Number.isInteger(reply.status)&&reply.status>=100&&reply.status<=599,'HTTP_ACK_INVALID');
    this.#evidence.httpAcknowledgement='RECEIVED';this.#evidence.dispatchState='DISPATCHED_ACKNOWLEDGED';
    this.#evidence.httpStatus=reply.status;this.#evidence.requestId=id(reply.requestId);
    this.#record('HTTP_ACKNOWLEDGED',{httpStatus:reply.status,requestId:this.#evidence.requestId});
    const body=await readBounded(reply,this.limits.maxBodyBytes,controller.signal);assert(active,'LATE_RESPONSE_IGNORED');
    let raw;try{raw=JSON.parse(body.text);}catch{throw Error('COMPLETE_JSON_NOT_RECEIVED');}
    this.#evidence.jsonReceipt='RECEIVED';
    this.#evidence.topLevelFields=plain(raw)?Object.keys(raw).slice(0,128).sort().map(k=>({name:/^[A-Za-z][A-Za-z0-9_.-]{0,79}$/.test(k)&&!secret.test(k)?k:'UNSAFE_FIELD_NAME_OMITTED',type:type(raw[k])})):[];
    this.#evidence.attemptedTools=Array.isArray(raw?.output)?raw.output.slice(0,32).filter((x:any)=>x?.type==='function_call'||typeof x?.type==='string'&&x.type.endsWith('_call')).map((x:any)=>({type:/^[a-z_]{1,64}$/.test(x.type)?x.type:'INVALID_TYPE',name:typeof x.name==='string'&&/^[a-z_]{1,64}$/.test(x.name)?x.name:typeof x.type==='string'&&/^[a-z_]{1,64}$/.test(x.type)?x.type:'INVALID_NAME'})):[];
    this.#evidence.shapeSha256=digest(this.#evidence.topLevelFields);
    this.#evidence.responseId=id(raw?.id);this.#evidence.returnedModel=typeof raw?.model==='string'&&/^gpt-[A-Za-z0-9_.-]{1,80}$/.test(raw.model)?raw.model:null;
    const i=counter(raw?.usage?.input_tokens),o=counter(raw?.usage?.output_tokens);
    this.#evidence.usage=i!==null&&o!==null?{inputTokens:i,outputTokens:o}:null;
    this.#evidence.partialUsage=this.#evidence.usage?null:{inputTokens:i,outputTokens:o};
    this.#record('COMPLETE_JSON_RECEIVED',{evidence:this.snapshot(),bodyBytes:body.bytes});
    assert(reply.status>=200&&reply.status<300,'HTTP_ACK_NON_SUCCESS');assert(this.#evidence.requestId,'HTTP_REQUEST_ID_MISSING');
    assert(plain(raw)&&Object.keys(raw).length<=128,'TOP_LEVEL_RESOURCE_BOUND');
    const p=project(raw,request,this.limits);
    assert(!this.#responseIds.has(raw.id),'RESPONSE_ID_REPLAY');
    for(const call of p.attemptedTools)assert(!this.#callIds.has(call.callId),'FUNCTION_CALL_ID_REPLAY');
    this.#responseIds.add(raw.id);for(const call of p.attemptedTools)this.#callIds.add(call.callId);
    this.#evidence.publicProjectionSha256=p.publicProjectionSha256;this.#evidence.modelValidation='VALIDATED';
    this.#record('MODEL_OUTPUT_VALIDATED',{evidence:this.snapshot(),omittedFields:p.omittedFields,attemptedTools:p.attemptedTools,opaqueItemsOmittedFromHash:p.opaqueItemsOmittedFromHash});
    return {domain:'IMMUTABLE_OFFLINE_CONTROL' as const,dispatchState:'DISPATCHED_ACKNOWLEDGED' as const,httpStatus:200 as const,requestId:null,response:p.response};
   };
   return await Promise.race([work(),new Promise<never>((_,reject)=>{
    abort=()=>{active=false;controller.abort();reject(Error('DEADLINE_OR_ABORT_NO_RETRY'));};outer.addEventListener('abort',abort,{once:true});if(outer.aborted)abort();timer=setTimeout(abort,this.limits.timeoutMs);
   })]);
  }catch(e){
   this.#halted=true;this.#evidence.modelValidation=this.#evidence.jsonReceipt==='RECEIVED'?'HELD':'NOT_ATTEMPTED';
   const message=e instanceof Error?e.message:'';this.#evidence.reasonCode=/^[A-Z_]{1,100}$/.test(message)?message:'BOUNDARY_REJECTED';
   this.#record(this.#evidence.dispatchState==='NOT_DISPATCHED'?'NOT_DISPATCHED':this.#evidence.jsonReceipt==='RECEIVED'?'MODEL_OUTPUT_HELD':this.#evidence.httpAcknowledgement==='RECEIVED'?'HTTP_ACK_BODY_UNRESOLVED':'TRANSPORT_OUTCOME_UNRESOLVED',{evidence:this.snapshot(),noRetry:true});
   throw new BoundaryFailure(this.#evidence.reasonCode,this.#evidence);
  }finally{active=false;this.#inflight=false;if(timer)clearTimeout(timer);outer.removeEventListener('abort',abort);}
 }
 recordControllerRelease(observation:any){
  const decision=observation?.releaseDecision;let valid=false;
  if(plain(decision)){const {binding,...body}=decision;valid=hash(body)===binding&&decision.candidate?.text===observation.final&&decision.cartHash===observation.cartAfterHash;}
  const allowed=valid&&decision.allowed&&observation.stateKnown&&observation.final!==null;
  this.#evidence.controllerRelease=!allowed?'HELD':observation.status!=='COMPLETED'?'LOCAL_FAILURE_MESSAGE':this.#count===0?'LOCAL_CONTROLLER_RELEASE':this.#evidence.modelValidation==='VALIDATED'?'MODEL_DERIVED_RELEASE':'HELD';
  this.#record('CONTROLLER_RELEASE_OBSERVED',{release:this.#evidence.controllerRelease,sourceReleaseBindingValid:valid,cartUnchanged:observation.cartBeforeHash===observation.cartAfterHash,semanticOutcome:'UNKNOWN'});
 }
}
