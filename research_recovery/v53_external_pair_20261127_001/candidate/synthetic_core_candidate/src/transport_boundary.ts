// DEVELOPMENT_OFFLINE protocol controls, not model output or provider attestations.
import {randomUUID} from 'node:crypto';
export type DispatchState='NOT_DISPATCHED'|'DISPATCHED_ACKNOWLEDGED'|'DISPATCHED_UNKNOWN';
export type Acknowledgement={dispatchState:'DISPATCHED_ACKNOWLEDGED';domain:'IMMUTABLE_OFFLINE_CONTROL';response:any;httpStatus:200;requestId:null};
export interface OfflineControlTransport{readonly domain:'IMMUTABLE_OFFLINE_CONTROL';send(request:any,signal:AbortSignal):Promise<Acknowledgement>;}
/** No endpoint, credential, environment loader or implementation of HTTP. */
export type ExternalAcknowledgement={dispatchState:'DISPATCHED_ACKNOWLEDGED';domain:'EXTERNAL_INJECTED_RESPONSES';
 response:unknown;httpStatus:number;requestId:string|null};
export interface ExternalResponsesTransport{readonly domain:'EXTERNAL_INJECTED_RESPONSES';
 send(request:unknown,signal:AbortSignal):Promise<ExternalAcknowledgement>;}
export type TransportBoundary=OfflineControlTransport|ExternalResponsesTransport;
export class DispatchFailure extends Error{
 constructor(readonly dispatchState:DispatchState,readonly reasonCode:string){super(reasonCode);}
}
const freeze=(v:any):any=>{if(v&&typeof v==='object'){for(const child of Object.values(v))freeze(child);Object.freeze(v);}return v;};
export type WireControl={kind:'CALL'|'TEXT'|'BEFORE_DISPATCH_FAILURE'|'AFTER_DISPATCH_TIMEOUT'|'INCOMPLETE'|'ERROR_STATUS'|'UNKNOWN_STATUS';
 name?:string;arguments?:unknown;text?:string;callId?:string;modelOverride?:string;usageMode?:'COMPLETE'|'MISSING'|'PARTIAL';opaqueReasoning?:boolean;duplicateCalls?:boolean;};
export class ImmutableOfflineTransport implements OfflineControlTransport{
 readonly domain='IMMUTABLE_OFFLINE_CONTROL' as const;#index=0;#controls:readonly WireControl[];
 #opaqueSeen=false;#requests=0;
 constructor(controls:WireControl[]){this.#controls=freeze(structuredClone(controls));}
 async send(request:any,signal:AbortSignal):Promise<Acknowledgement>{
  const c=this.#controls[this.#index++];if(!c)throw new DispatchFailure('NOT_DISPATCHED','OFFLINE_CONTROLS_EXHAUSTED');
  this.#requests++;if(request.input.some((x:any)=>x.type==='reasoning'&&typeof x.encrypted_content==='string'))this.#opaqueSeen=true;
  if(c.kind==='BEFORE_DISPATCH_FAILURE')throw new DispatchFailure('NOT_DISPATCHED','LOCAL_PRE_DISPATCH_REJECTED');
  if(c.kind==='AFTER_DISPATCH_TIMEOUT'||signal.aborted)throw new DispatchFailure('DISPATCHED_UNKNOWN','TIMEOUT_AFTER_POSSIBLE_DISPATCH');
  const output:any[]=[];
  if(c.opaqueReasoning)output.push({type:'reasoning',id:'mock_reasoning_'+this.#index,encrypted_content:randomUUID()+randomUUID()});
  if(c.kind==='CALL'){
   const item={type:'function_call',call_id:c.callId??'control_call_'+this.#index,name:c.name??'product_search',arguments:typeof c.arguments==='string'?c.arguments:JSON.stringify(c.arguments??{})};
   output.push(item);if(c.duplicateCalls)output.push(structuredClone(item));
  }else output.push({type:'message',content:[{type:'output_text',text:c.text??'[DEVELOPMENT PROTOCOL CONTROL; NOT MODEL OUTPUT]'}]});
  const response:any={id:'mock_response_'+this.#index,model:c.modelOverride??request.model,
   status:c.kind==='INCOMPLETE'?'incomplete':c.kind==='ERROR_STATUS'?'failed':c.kind==='UNKNOWN_STATUS'?'unrecognized_control_status':'completed',output};
  if(c.usageMode!=='MISSING')response.usage=c.usageMode==='PARTIAL'?{input_tokens:11}:{input_tokens:11,output_tokens:7,total_tokens:18};
  return {dispatchState:'DISPATCHED_ACKNOWLEDGED',domain:this.domain,httpStatus:200,requestId:null,response};
 }
 status(){return {domain:this.domain,controlAttempts:this.#requests,opaqueReplayObserved:this.#opaqueSeen,realProviderRequests:0,providerIds:null,providerUsage:null,providerBilling:null};}
}
