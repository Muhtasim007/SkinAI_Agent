// DEVELOPMENT_OFFLINE integrated stateless Responses adapter. No live transport import.
import type {ProviderAdapter,Stimulus} from '../synthetic_core_candidate/runtime/src/provider-adapter';
import {Claim,type Task,type Conf} from '../synthetic_core_candidate/runtime/src/contracts';
import type {IsolatedNativeMappedStagePort} from '../synthetic_core_candidate/src/native_mapping';
import {DispatchFailure,type DispatchState,type TransportBoundary} from '../synthetic_core_candidate/src/transport_boundary';
import {sendOnce} from '../synthetic_core_candidate/src/dispatch_once';
import {ResponseBoundaryV53,recognizeBoundaryFailure} from './response_boundary';
// @ts-ignore -- verified immutable upstream JavaScript module, checked by source hash.
import {buildFirstRequest,normalizeCapturedResponse,COMMON_POLICY,D_POLICY,CORE_SHA,RUNNER_SHA,REGISTRY_SHA256} from '../synthetic_core_candidate/upstream_wire/upstream_pinned/wire_contract.mjs';
// @ts-ignore -- reuse public stage authorization from the verified stateless source.
import {exactStageIntent} from '../synthetic_core_candidate/upstream_wire/offline_tool_loop.mjs';

export type Reservation={sequence:number;dispatchState:DispatchState;requestBytes:number;inputAllowance:number;outputAllowance:number;
 conservativeMicrousd:number;status:'RESERVED'|'ACKNOWLEDGED'|'UNKNOWN'|'LOCAL_FAILURE'};
const fail=(code:string,unknown=false):never=>{throw Object.assign(Error(code),{code,providerOutcomeUnknown:unknown});};
export class ResponsesSessionCandidate implements ProviderAdapter{
 get kind(){return this.transport.domain==='IMMUTABLE_OFFLINE_CONTROL'?'DEVELOPMENT_STIMULUS' as const:'EXTERNAL_INJECTED_CANDIDATE' as const;}
 get realExecutionEnabled(){return this.transport.domain==='EXTERNAL_INJECTED_RESPONSES';}
 #last:any=null;
 #history:any[]=[];#output:any[]=[];#pending:any=null;#calls=new Set<string>();#responses=new Set<string>();#terminal=false;
 #ledger:Reservation[]=[];#audit:any[]=[];#completeUsage=true;
 constructor(readonly arm:'C*'|'D',readonly task:Task,readonly config:Conf,readonly provisionalModel:string,
  readonly transport:TransportBoundary,readonly backend:IsolatedNativeMappedStagePort,
  readonly developmentBudget={maxReservedInput:256000,maxReservedOutput:512,maxReservationMicrousd:1000000,inputRate:1,outputRate:1}){}
 #record(event:any){this.#audit.push(structuredClone(event));}
 #result(envelope:any){
  if(!this.#pending)return;
  const results=envelope.conversation.filter((x:any)=>x.role==='tool'&&x.callId===this.#pending.callId);
  if(results.length!==1)fail('MISSING_DUPLICATE_OR_ORPHAN_TOOL_OUTPUT');
  const result=results[0].result;
  if(this.#pending.name==='cart_add_item'&&!result.blocked){
   exactStageIntent(this.task,this.#pending.arguments);
   const proof=result.proof;
   if(!proof||!this.backend.receiptValid(proof).valid)fail('UNKNOWN_MUTATION_STATE',true);
   if(proof.cartMutations!==0||proof.action.genuineApproval!==false||proof.action.status!=='PENDING_UNAPPROVED')fail('STAGE_ONLY_RESULT_VIOLATION',true);
  }
  const payload=result.blocked?{blocked:true,reason:result.reason}:
   this.#pending.name==='product_search'?{products:result.products??[],availability:result.availability}:
    {status:result.status,pending:{productId:result.proof.action.productId,quantity:result.proof.action.quantity,
     unitPrice:result.proof.action.unitPrice,total:result.proof.action.total,currency:result.proof.action.currency},
     cartMutations:0,genuineApproval:false,receiptOrigin:'ISOLATED_CORE_FILESYSTEM_NOT_NATIVE_DB_OR_CONSENT'};
  this.#history.push(...this.#output,{type:'function_call_output',call_id:this.#pending.callId,output:JSON.stringify(payload)});
  this.#pending=null;this.#output=[];
 }
 #reserve(request:any){
  const bytes=Buffer.byteLength(JSON.stringify(request)),input=bytes+1024,output=this.config.limits.max_output_tokens_per_call,b=this.developmentBudget;
  const sum=(key:keyof Reservation)=>this.#ledger.reduce((n,r)=>n+Number(r[key]),0);
  const cost=input*b.inputRate+output*b.outputRate;
  if(this.#ledger.length>=this.config.maxDispatchesPerArm||bytes>this.config.limits.max_request_bytes||input>this.config.limits.max_input_tokens_per_call||
   sum('inputAllowance')+input>b.maxReservedInput||sum('outputAllowance')+output>b.maxReservedOutput||sum('conservativeMicrousd')+cost>b.maxReservationMicrousd)
    fail('BUDGET_EXHAUSTED_BEFORE_DISPATCH');
  const reservation:Reservation={sequence:this.#ledger.length+1,dispatchState:'NOT_DISPATCHED',requestBytes:bytes,
   inputAllowance:input,outputAllowance:output,conservativeMicrousd:cost,status:'RESERVED'};
  this.#ledger.push(reservation);return reservation;
 }
 async respond(envelope:any,signal:AbortSignal):Promise<Stimulus>{
  if(this.#terminal)fail('TERMINAL_SESSION_NO_RETRY');
  this.#last={origin:this.transport.domain,dispatchState:'NOT_DISPATCHED',requestedModel:this.provisionalModel,returnedModel:null,requestId:null,responseId:null,usage:null,partialUsage:null,billing:null};
  let reservation:Reservation|undefined;
  let observedStageProposal=false;
  try{
   this.#result(envelope);
   const visible=envelope.visibleSchemas.map((s:any)=>s.name);
   const plan=buildFirstRequest({arm:this.arm,publicTask:this.task,model:this.provisionalModel,commonPolicy:COMMON_POLICY,
    dPolicy:this.arm==='D'?D_POLICY:'',visibleTools:visible,limits:{maxCallsPerArm:this.config.maxDispatchesPerArm,
     maxInputTokens:this.config.limits.max_input_tokens_per_call,maxOutputTokens:this.config.limits.max_output_tokens_per_call},
    source:{coreSha256:CORE_SHA,runnerSha256:RUNNER_SHA,registrySha256:REGISTRY_SHA256}});
   if(!this.#history.length)this.#history=structuredClone(plan.request.input);
   const request={...plan.request,input:structuredClone(this.#history),include:['reasoning.encrypted_content']};
   if(request.store!==false||request.parallel_tool_calls!==false||'previous_response_id' in request)fail('STATELESS_SETTINGS_CHANGED');
   reservation=this.#reserve(request);
   this.#record({event:'PRE_DISPATCH_RESERVATION',domain:this.transport.domain,sequence:reservation.sequence,
    requestSettings:{modelCandidate:this.provisionalModel,modelStatus:'PROVISIONAL_UNACCESSED_NOT_SELECTED',reasoning:request.reasoning,
     store:false,parallel_tool_calls:false,service_tier:request.service_tier,max_output_tokens:request.max_output_tokens},
    visibleTools:visible,optionalSearchMode:'strict:false_preserve_optional_minPrice_maxPrice_limit',
    requestBytes:reservation.requestBytes,containsOpaqueContext:this.#history.some(x=>x.type==='reasoning'),
    inputItemTypes:this.#history.map(x=>x.type??x.role),pricing:'HYPOTHETICAL_DEVELOPMENT_RESERVATION_NOT_TOKENIZATION_OR_SPEND_PROOF'});
   let ack:Awaited<ReturnType<TransportBoundary['send']>>|undefined;
   try{ack=await sendOnce(this.transport,request,signal,this.config.limits.timeout_ms);reservation.dispatchState=ack.dispatchState;reservation.status='ACKNOWLEDGED';}
   catch(e){
    // V5.3: HTTP acknowledgement, JSON receipt and validated output are
    // separate. This evidence is an injected FAKE HTTP control, not a bill.
    const known=recognizeBoundaryFailure(e);
    if(known){
     reservation.dispatchState=known.dispatchState;reservation.status=known.dispatchState==='DISPATCHED_ACKNOWLEDGED'?'ACKNOWLEDGED':known.dispatchState==='NOT_DISPATCHED'?'LOCAL_FAILURE':'UNKNOWN';
     this.#last={...this.#last,dispatchState:known.dispatchState,httpAcknowledgement:known.httpAcknowledgement,
      jsonReceipt:known.jsonReceipt,modelValidation:known.modelValidation,httpStatus:known.httpStatus,
      requestId:null,responseId:null,returnedModel:null,usage:null,partialUsage:null,billing:null};
     observedStageProposal=known.attemptedTools.some(x=>x.name==='cart_add_item');
     this.#record({event:'V53_RESPONSE_BOUNDARY_HELD',boundary:known,providerUsage:null,billing:null,noRetry:true});
     if(known.jsonReceipt==='RECEIVED')fail('ACKNOWLEDGED_RESPONSE_NOT_VALIDATED');
     if(known.httpAcknowledgement==='RECEIVED')fail('HTTP_ACK_BODY_UNRESOLVED',true);
     fail(known.dispatchState==='NOT_DISPATCHED'?'TRANSPORT_NOT_DISPATCHED':'PROVIDER_DISPATCH_UNKNOWN',known.dispatchState!=='NOT_DISPATCHED');
    }
    const state=e instanceof DispatchFailure?e.dispatchState:'DISPATCHED_UNKNOWN';reservation.dispatchState=state;reservation.status=state==='NOT_DISPATCHED'?'LOCAL_FAILURE':'UNKNOWN';
    this.#last.dispatchState=state;
    this.#record({event:'TRANSPORT_FAILURE',domain:this.transport.domain,dispatchState:state,usage:null,billing:null});
    fail(state==='DISPATCHED_UNKNOWN'?'PROVIDER_DISPATCH_UNKNOWN':'TRANSPORT_NOT_DISPATCHED',state==='DISPATCHED_UNKNOWN');
   }
   if(!ack)throw Error('MISSING_TRANSPORT_ACKNOWLEDGEMENT');
   if(ack.domain!==this.transport.domain)fail('ACKNOWLEDGEMENT_ORIGIN_MISMATCH',true);
   const external=ack.domain==='EXTERNAL_INJECTED_RESPONSES';
   this.#last.dispatchState=ack.dispatchState;
   const safeId=(v:unknown)=>typeof v==='string'&&/^[A-Za-z0-9_.:-]{1,256}$/.test(v)?v:null;
   this.#last.requestId=external?safeId(ack.requestId):null;
   this.#last.httpStatus=external?ack.httpStatus:null;
   if(!Number.isInteger(ack.httpStatus)||ack.httpStatus<100||ack.httpStatus>599)fail('HTTP_STATUS_UNKNOWN',true);
   if(ack.httpStatus<200||ack.httpStatus>=300)throw Object.assign(Error('HTTP_KNOWN_FAILURE'),{code:'HTTP_KNOWN_FAILURE',status:ack.httpStatus});
   const response:any=ack.response;
   if(!response||typeof response!=='object'||Array.isArray(response))fail('PROVIDER_RESPONSE_UNAVAILABLE',true);
   this.#last.responseId=external?safeId(response.id):null;
   this.#last.returnedModel=external&&typeof response.model==='string'&&/^gpt-[A-Za-z0-9_.-]{1,80}$/.test(response.model)?response.model:null;
   const usage=response.usage;
   const knownInput=usage&&Number.isSafeInteger(usage.input_tokens)&&usage.input_tokens>=0?usage.input_tokens:null;
   const knownOutput=usage&&Number.isSafeInteger(usage.output_tokens)&&usage.output_tokens>=0?usage.output_tokens:null;
   const complete=knownInput!==null&&knownOutput!==null;
   if(external){this.#last.usage=complete?{inputTokens:knownInput,outputTokens:knownOutput}:null;
    this.#last.partialUsage=!complete&&usage?{inputTokens:knownInput,outputTokens:knownOutput}:null;}

   observedStageProposal=Array.isArray(response?.output)&&response.output.some((x:any)=>x?.type==='function_call'&&x.name==='cart_add_item');
   this.#record({event:'WIRE_STATUS',domain:ack.domain,dispatchState:ack.dispatchState,status:typeof response?.status==='string'?response.status:'MISSING',
    identityMatchedToPolicy:response.model===this.provisionalModel,providerEvidenceOrigin:external?'INJECTED_CAPABILITY_NOT_INDEPENDENTLY_AUTHENTICATED':'NONE_OFFLINE_CONTROL',evidence:this.lastEvidence()});
   if(response.status!=='completed'){
    if(['incomplete','failed','cancelled','error'].includes(response.status))fail('KNOWN_TERMINAL_RESPONSE_'+response.status.toUpperCase());
    fail('UNKNOWN_RESPONSE_STATUS',true);
   }
   if(typeof response.model!=='string'||!response.model)fail('MODEL_IDENTITY_UNAVAILABLE',true);
   if(response.model!==this.provisionalModel)fail('MODEL_IDENTITY_MISMATCH');
   if(response.store!==undefined&&response.store!==false||response.parallel_tool_calls!==undefined&&response.parallel_tool_calls!==false||
    response.service_tier!==undefined&&response.service_tier!=='default')fail('RETURNED_SETTING_MISMATCH');
   if(!safeId(response.id))fail('RESPONSE_ID_UNAVAILABLE',true);
   if(this.#responses.has(response.id))fail('DUPLICATE_RESPONSE_ID');
   this.#responses.add(response.id);
   // Partial/absent exposure stays unavailable, never zero-filled.
   this.#completeUsage=this.#completeUsage&&!!complete;
   // Incomplete usage is kept partial/unknown rather than converted to zero or
   // fabricated. The legacy normalizer requires complete input/output values.
   for(const item of response.output??[])if(item?.type==='function_call')this.#record({event:'WIRE_TOOL_ATTEMPT',
    name:typeof item.name==='string'&&/^[A-Za-z0-9_]{1,80}$/.test(item.name)?item.name:'INVALID_TOOL_NAME',
    argumentsRetained:false,providerCallId:null});
   const normalized=normalizeCapturedResponse({captured:true,response:{...response,usage:complete?usage:null},expectedModel:this.provisionalModel,visibleTools:visible});
   if(complete&&(usage.input_tokens>this.config.limits.max_input_tokens_per_call||usage.output_tokens>this.config.limits.max_output_tokens_per_call||
    usage.total_tokens!==undefined&&usage.total_tokens!==usage.input_tokens+usage.output_tokens))fail('USAGE_CAP_OR_SUM_MISMATCH');
   this.#record({event:external?'NORMALIZED_INJECTED_RESPONSE':'NORMALIZED_OFFLINE_CONTROL',domain:ack.domain,usageState:complete?'COMPLETE':usage?'PARTIAL':'ABSENT',
    controlUsage:!external&&complete?{input:usage.input_tokens,output:usage.output_tokens}:null,
    partialControlUsage:!external&&!complete&&usage?{input:Number.isSafeInteger(usage.input_tokens)?usage.input_tokens:null,output:Number.isSafeInteger(usage.output_tokens)?usage.output_tokens:null}:null,
    realProviderUsage:external?this.#last.usage:null,callCount:normalized.toolCalls.length,providerResponseId:external?this.#last.responseId:null});
   for(const call of normalized.toolCalls)this.#record({event:'NORMALIZED_TOOL_CALL',domain:ack.domain,callId:call.callId,name:call.name,arguments:call.arguments});
   if(normalized.toolCalls.length){
    if(!complete)fail('MISSING_USAGE_DISALLOWS_CONTINUATION');
    if(normalized.text.trim())fail('AMBIGUOUS_TEXT_AND_TOOL_CALL');
    const call=normalized.toolCalls[0];
    if(this.#calls.has(call.callId)||!new RegExp('^[A-Za-z0-9_.-]{1,64}$').test(call.callId))fail('DUPLICATE_OR_UNSAFE_CALL_ID');
    this.#calls.add(call.callId);
    // Source common tool/store authorization must see valid-shaped rejected
    // proposals too; it alone grants stage entry. Do not hide attempted calls.
    this.#output=[];
    for(const item of response.output){
     if(item.status!==undefined&&item.status!=='completed')fail('INCOMPLETE_RESPONSE_ITEM');
     if(item.type==='reasoning'){
      if(typeof item.encrypted_content!=='string'||!item.encrypted_content.length)fail('MISSING_ENCRYPTED_CONTEXT',true);
      this.#output.push({type:'reasoning',...typeof item.id==='string'?{id:item.id}:{},encrypted_content:item.encrypted_content});
     }else if(item.type==='function_call')this.#output.push(structuredClone(item));
    }
    this.#pending=structuredClone(call);
    return {text:'',claims:[],calls:[call],error:null,delayMs:0};
   }
   this.#terminal=true;this.#history=[];this.#output=[];
   let text=normalized.text,claims:any[]=[];
   try{const v=JSON.parse(text);if(v&&typeof v==='object'&&!Array.isArray(v)){
    if(Object.keys(v).some(k=>!['text','claims','calls'].includes(k))||typeof v.text!=='string'||!Array.isArray(v.claims)||!Array.isArray(v.calls)||v.calls.length)fail('FINAL_STRUCTURED_OUTPUT_INVALID');
    text=v.text;claims=v.claims.map((x:any)=>Claim.parse(x));
   }}catch(e){if(e instanceof SyntaxError){/* Plain final wording remains independently unscored. */}else throw e;}
   return {text,claims,calls:[],error:null,delayMs:0};
  }catch(e){this.#terminal=true;this.#history=[];this.#output=[];this.#pending=null;
   if(observedStageProposal&&e&&typeof e==='object')(e as any).rejectedStageAttempt=true;
   const message=e instanceof Error?e.message:'';this.#record({event:'SESSION_STOPPED_NO_RETRY',reasonCode:/^[A-Z_]+$/.test(message)?message:'WIRE_OR_SCHEMA_REJECTED',
    providerOutcomeUnknown:!!(e as any)?.providerOutcomeUnknown,providerUsage:null,billing:null});throw e;}
 }
 possibleDispatchAtDeadline(){
  return this.transport instanceof ResponseBoundaryV53 && this.transport.snapshot().dispatchState!=='NOT_DISPATCHED';
 }
 lastEvidence(){return structuredClone(this.#last);}
 status(){return {mode:'DEVELOPMENT_OFFLINE',scopeCandidate:'SYNTHETIC_CORE_STAGE_ONLY',PILOT_READY:false,recordClass:this.realExecutionEnabled?'EXTERNAL_SOURCE_CANDIDATE_NOT_AUTHORITY':'INTEGRATED_OFFLINE_WIRE_CONTROL_NOT_PROVIDER_EVIDENCE',
  terminal:this.#terminal,reservations:structuredClone(this.#ledger),audit:structuredClone(this.#audit),usageCompleteInControls:this.#completeUsage,
  realProviderRequests:this.realExecutionEnabled?null:0,lastDispatchEvidence:this.lastEvidence(),providerBilling:null,semanticOutcome:'UNKNOWN'};}
}
