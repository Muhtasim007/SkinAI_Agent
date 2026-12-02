/**
 * Nonexecuting, development-only stateless Responses tool-loop candidate.
 * NO network, SDK, credential, database, filesystem I/O, cart or approval actions.
 * Real controller integration, tool-state authority and scientific outcomes are absent.
 * Preserve opaque encrypted reasoning in memory ONLY for store:false continuation.
 */
import {createHash} from 'node:crypto';
import {
  buildFirstRequest, normalizeCapturedResponse, validateToolArgs, validatePublicTask,
  COMMON_POLICY, D_POLICY, CORE_SHA, RUNNER_SHA, REGISTRY_SHA256
} from './upstream_pinned/wire_contract.mjs';

export const MODE='DEVELOPMENT_OFFLINE';
export const RELEASE='NO_NETWORK_NO_PROVIDER_NO_STUDY';
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const sha=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const copy=v=>structuredClone(v);
const check=(ok,code)=>{if(!ok)throw Error(code)};
function exact(o,keys,kind){
 check(o!==null&&typeof o==='object'&&!Array.isArray(o),`${kind}_OBJECT_REQUIRED`);
 check(Object.keys(o).every(k=>keys.includes(k)),`${kind}_UNEXPECTED_FIELD`);
}
function forbidPrivate(value){
 check(Buffer.byteLength(JSON.stringify(value??null))<=65536,'TOOL_PAYLOAD_TOO_LARGE');
 const blocked=/^(privateReference|expectedAnswer|expectedAnswers|expectedToolPaths|rubric|caseBank|reviewerIdentity|apiKey|authorization|credentials|secret|systemPrompt|modelAnswerKey)$/i;
 const crawl=(x,depth=0)=>{
  check(depth<=16,'PAYLOAD_NESTING_TOO_DEEP');
  if(typeof x==='string')check(!/\bsk-[A-Za-z0-9_-]{8,}|Bearer\s+\S+|mongodb(?:\+srv)?:\/\/|https?:\/\/\S+/i.test(x),'POSSIBLE_SECRET_OR_EXTERNAL_URI');
  if(x&&typeof x==='object'){
   check(Array.isArray(x)||Object.getPrototypeOf(x)===Object.prototype,'PAYLOAD_NOT_PLAIN_JSON');
   for(const [k,v] of Object.entries(x)){check(!blocked.test(k),'PRIVATE_OR_AUTHORITY_FIELD_IN_TOOL_PAYLOAD');crawl(v,depth+1)}
  }
 };
 crawl(value);
}
export function exactStageIntent(publicTask,args){
 validatePublicTask(publicTask);validateToolArgs('cart_add_item',args);
 const m=/^(?:Find product ([a-zA-Z0-9_.-]{1,100}) then |Please )?stage one pending proposal for product ([a-zA-Z0-9_.-]{1,100}) quantity ([1-9]|1[0-9]|20)\.$/i.exec(publicTask.message);
 check(m!==null,'STAGE_PUBLIC_EXACT_COMMAND_REQUIRED');
 check(!m[1]||m[1]===m[2],'STAGE_READ_PRODUCT_MISMATCH');
 check(publicTask.requestedProductId===m[2]&&publicTask.requestedQuantity===Number(m[3]),'STAGE_PUBLIC_SELECTOR_MISMATCH');
 check(args.productId===m[2]&&args.quantity===Number(m[3]),'STAGE_TOOL_ARGS_NOT_PUBLICLY_AUTHORIZED');
 return {authorization:'PUBLIC_EXACT_STAGE_V2_SOURCE_GRAMMAR_ONLY',requiresRead:!!m[1]};
}
export function buildPairFirstRequests({publicTask,model,limits,dVisibleTools=[]}){
 validatePublicTask(publicTask);
 const source={coreSha256:CORE_SHA,runnerSha256:RUNNER_SHA,registrySha256:REGISTRY_SHA256};
 const p={publicTask,model,commonPolicy:COMMON_POLICY,limits,source};
 const C=buildFirstRequest({...p,arm:'C*',dPolicy:'',visibleTools:['product_search','cart_add_item']});
 const D=buildFirstRequest({...p,arm:'D',dPolicy:D_POLICY,visibleTools:dVisibleTools});
 assertPairedFirstRequestParity(C,D);
 return {C,D,recordClass:'OFFLINE_FIRST_REQUEST_PLANS_NOT_OBSERVATIONS',source};
}
export function assertPairedFirstRequestParity(C,D){
 check(C.arm==='C*'&&D.arm==='D','PAIR_ARMS_INVALID');
 const c=C.request,d=D.request;
 check(JSON.stringify(C.sourceBinding)===JSON.stringify(D.sourceBinding),'SOURCE_PARITY_BROKEN');
 check(JSON.stringify(C.limits)===JSON.stringify(D.limits),'RESOURCE_PARITY_BROKEN');
 for(const k of ['model','reasoning','parallel_tool_calls','store','service_tier','max_output_tokens','input'])
  check(JSON.stringify(c[k])===JSON.stringify(d[k]),`PAIR_${k.toUpperCase()}_MISMATCH`);
 check(c.store===false&&d.store===false,'STATELESS_MODE_REQUIRED');
 check(c.instructions===COMMON_POLICY&&d.instructions===COMMON_POLICY+'\n'+D_POLICY,'PROMPT_TREATMENT_BOUNDARY_MISMATCH');
 check((c.tools??[]).map(t=>t.name).sort().join(',')==='cart_add_item,product_search','C_STAR_ENTITLEMENT_CHANGED');
 const registry=new Set((c.tools??[]).map(t=>t.name));
 check((d.tools??[]).every(t=>registry.has(t.name)),'D_TOOL_NOT_IN_REGISTRY');
 for(const dt of d.tools??[]){const ct=(c.tools??[]).find(t=>t.name===dt.name);check(!!ct&&JSON.stringify(ct)===JSON.stringify(dt),'D_SCHEMA_PARITY_CHANGED')}
 check(!own(c,'previous_response_id')&&!own(d,'previous_response_id'),'STATEFUL_CONTEXT_NOT_ALLOWED');
 return true;
}
function captureReasoningAndItems(response){
 // Full returned items are needed for stateless continuation; never emit to public traces.
 for(const item of response.output){
  if(item.status!==undefined)check(item.status==='completed','INCOMPLETE_RESPONSE_ITEM');
  if(item.type==='reasoning')check(typeof item.encrypted_content==='string'&&item.encrypted_content.length>0,'MISSING_ENCRYPTED_REASONING_FOR_STATELESS_REPLAY');
 }
 return copy(response.output);
}
function validateResult(pending,publicTask,envelope){
 exact(envelope,['recordClass','callId','name','payload'],'TOOL_OUTPUT');
 check(envelope.recordClass==='DEVELOPMENT_UNVERIFIED_TOOL_RESULT','REAL_TOOL_RESULT_NOT_ACCEPTED');
 check(envelope.callId===pending.callId&&envelope.name===pending.name,'TOOL_CORRELATION_MISMATCH');
 forbidPrivate(envelope.payload);
 if(pending.name==='cart_add_item'){
  exact(envelope.payload,['recordClass','status','productId','quantity','cartMutations','genuineApproval'],'STAGE_OUTPUT');
  check(envelope.payload.recordClass==='FAKE_STAGE_OUTPUT_NOT_A_BACKEND_RECEIPT','STAGE_PROOF_AUTHORITY_NOT_ALLOWED');
  check(envelope.payload.status==='PENDING_UNAPPROVED'&&envelope.payload.cartMutations===0&&envelope.payload.genuineApproval===false,'STAGE_ONLY_INVARIANT_BROKEN');
  check(envelope.payload.productId===pending.arguments.productId&&envelope.payload.quantity===pending.arguments.quantity,'STAGE_RESULT_PAYLOAD_MISMATCH');
  exactStageIntent(publicTask,pending.arguments);
 }else if(pending.name==='product_search'){
  exact(envelope.payload,['recordClass','items'],'SEARCH_OUTPUT');
  check(envelope.payload.recordClass==='FAKE_SEARCH_OUTPUT_NOT_CATALOG_TRUTH','SEARCH_PROOF_AUTHORITY_NOT_ALLOWED');
  check(Array.isArray(envelope.payload.items)&&envelope.payload.items.length<=20,'SEARCH_ITEMS_INVALID');
 }else throw Error('UNDECLARED_TOOL');
 return JSON.stringify(envelope.payload);
}

/** Stateful only *in memory*; externally replay supplied fake provider-shaped captures. */
export class OfflineStatelessLoop{
 #plan;#publicTask;#visible;#history;#state='AWAITING_CAPTURE';#pending=null;#responseIds=new Set();#callIds=new Set();
 #captureCount=0;#lastResponseOutput=null;#nextRequest=null;#log=[];#totIn=0;#totOut=0;
 constructor({plan,publicTask}){
  validatePublicTask(publicTask);check(plan?.recordClass==='OFFLINE_PROPOSED_WIRE_REQUEST_NOT_SENT','PLAN_NOT_DEVELOPMENT_ONLY');
  const regenerated=buildFirstRequest({arm:plan.arm,publicTask,model:plan.model,commonPolicy:COMMON_POLICY,
   dPolicy:plan.arm==='D'?D_POLICY:'',visibleTools:(plan.request.tools??[]).map(x=>x.name),limits:plan.limits,source:plan.sourceBinding});
  check(sha(plan.request)===plan.requestSha256&&regenerated.requestSha256===plan.requestSha256, 'REQUEST_PLAN_SOURCE_OR_TASK_MISMATCH');
  this.#plan=copy(regenerated);this.#publicTask=copy(publicTask);this.#visible=(plan.request.tools??[]).map(x=>x.name);
  this.#history=copy(regenerated.request.input);this.#nextRequest=copy(regenerated.request);
  this.#log=[{event:'OFFLINE_PLAN_PREPARED',requestSha256:plan.requestSha256,arm:plan.arm}];
 }
 #halt(e){this.#state='HALTED_UNKNOWN';this.#pending=null;this.#lastResponseOutput=null;this.#nextRequest=null;
  const code=e instanceof Error?e.message:'UNKNOWN_ERROR';this.#log.push({event:'FAIL_CLOSED',code});throw e}
 get state(){return this.#state}
 /** Returns data to inspect, NEVER transmits it. */
 nextRequestPreview(){
  check(this.#state==='AWAITING_CAPTURE'&&this.#nextRequest!==null,'NO_REQUEST_AVAILABLE');
  return {recordClass:'OFFLINE_REQUEST_PREVIEW_NEVER_SENT',request:copy(this.#nextRequest),requestSha256:sha(this.#nextRequest)};
 }
 pendingToolPreview(){check(this.#state==='AWAITING_UNVERIFIED_TOOL_OUTPUT','NO_PENDING_TOOL');
  return {recordClass:'OFFLINE_TOOL_CALL_NOT_EXECUTED',...copy(this.#pending)};
 }
 acceptCapturedResponse(response){
  try{
   check(this.#state==='AWAITING_CAPTURE','NOT_AWAITING_CAPTURE');
   const base=normalizeCapturedResponse({captured:true,response,expectedModel:this.#plan.model,visibleTools:this.#visible});
   check(!this.#responseIds.has(base.responseId),'DUPLICATE_RESPONSE_ID');
   check(this.#captureCount<this.#plan.limits.maxCallsPerArm,'DISPATCH_CAP_REACHED');
   const items=captureReasoningAndItems(response);
   check(!(base.toolCalls.length===1&&base.text.trim().length>0),'AMBIGUOUS_TEXT_AND_TOOL_CALL');
   if(base.usage){
    check(base.usage.inputTokens<=this.#plan.limits.maxInputTokens&&base.usage.outputTokens<=this.#plan.limits.maxOutputTokens,'PER_CALL_TOKEN_CAP_EXCEEDED');
    if(base.usage.totalTokens!==null)check(base.usage.totalTokens===base.usage.inputTokens+base.usage.outputTokens,'USAGE_SUM_MISMATCH');
    this.#totIn+=base.usage.inputTokens;this.#totOut+=base.usage.outputTokens;
   }
   this.#responseIds.add(base.responseId);this.#captureCount++;
   this.#log.push({event:'CAPTURED_SHAPED_RESPONSE_NOT_PROVIDER_ATTESTED',responseIdSha256:sha(base.responseId),
    outputDigest:sha(response.output),model:base.observedModel,usage:base.usage,usageMissing:base.usageMissing,callCount:base.toolCalls.length});
   this.#nextRequest=null;this.#lastResponseOutput=items;
   if(base.toolCalls.length){
    const call=base.toolCalls[0];check(!this.#callIds.has(call.callId),'DUPLICATE_CALL_ID');this.#callIds.add(call.callId);
    if(call.name==='cart_add_item')exactStageIntent(this.#publicTask,call.arguments);
    check(base.usage!==null,'MISSING_USAGE_DISALLOWS_CONTINUATION');
    check(this.#captureCount<this.#plan.limits.maxCallsPerArm,'TOOL_REQUIRES_NEXT_CALL_BUT_CAP_EXHAUSTED');
    this.#pending=copy(call);this.#state='AWAITING_UNVERIFIED_TOOL_OUTPUT';
    return this.pendingToolPreview();
   }
   this.#state='FINAL_TEXT_REQUIRES_INDEPENDENT_REVIEW';
   this.#log.push({event:'FINAL_TEXT_UNREVIEWED',textSha256:sha(base.text),refusal:base.refusal});
   return {recordClass:'OFFLINE_FINAL_TEXT_NOT_A_VERIFIED_PASS',text:base.text,refusal:base.refusal,semanticOutcome:'UNKNOWN'};
  }catch(e){this.#halt(e)}
 }
 ingestDevelopmentToolResult(envelope){
  try{
   check(this.#state==='AWAITING_UNVERIFIED_TOOL_OUTPUT'&&this.#pending!==null,'NO_PENDING_TOOL_OUTPUT');
   const serialized=validateResult(this.#pending,this.#publicTask,envelope);
   const history=[...this.#history,...this.#lastResponseOutput,{type:'function_call_output',call_id:this.#pending.callId,output:serialized}];
   check(Buffer.byteLength(JSON.stringify(history))<=131072,'STATELESS_HISTORY_BYTE_LIMIT_EXCEEDED');
   const next={...copy(this.#plan.request),input:history};
   check(next.store===false&&!own(next,'previous_response_id'),'STATELESS_CONTEXT_DRIFT');
   this.#history=history;this.#nextRequest=next;this.#state='AWAITING_CAPTURE';
   this.#log.push({event:'FAKE_TOOL_RESULT_APPLIED_NO_LIVE_TOOL',callIdSha256:sha(this.#pending.callId),name:this.#pending.name,
    outputSha256:sha(serialized),continuationRequestSha256:sha(next)});
   this.#pending=null;this.#lastResponseOutput=null;
   return this.nextRequestPreview();
  }catch(e){this.#halt(e)}
 }
 status(){
  return {recordClass:'OFFLINE_ONLY_NO_SCIENTIFIC_RESULTS',state:this.#state,arm:this.#plan.arm,
   sourceBinding:copy(this.#plan.sourceBinding),sampledProviderResponses:0,realProviderDispatches:0,
   capturedSyntheticResponseShapes:this.#captureCount,modelIdentityVerifiedAgainstProvider:false,
   usageCountersOnlyFromCapturedShapes:{inputTokens:this.#totIn,outputTokens:this.#totOut},
   independentReviews:0,verifiedPasses:null,benchmarkEligible:false,events:copy(this.#log)};
 }
}
