import {validateGate,bytesHash,digest,requireValue,RUNTIME,type Configuration,type Origin} from './contracts';
import {persistEvent} from './latch';
export type Outcome='COMPATIBLE_WITHIN_TESTED_REQUEST'|'INCOMPATIBLE'|'INCONCLUSIVE'|'UNKNOWN_DISPATCH_STATE';
export type Phase='INIT'|'GATED'|'DISPATCH'|'ACK'|'BODY'|'JSON'|'VALIDATION'|'TERMINAL';
export interface State {
 schemaVersion:'3.0_DETACHED_INTEGRITY';runtimeSha256:string;adapterSha256:string;configurationSha256:string|null;payloadSha256:string|null;authorizationSha256:string|null;
 origin:'NONE'|Origin;validatorOrigin:'NOT_RUN'|'LOCAL_VALIDATION_REPLAY';controllerRelease:'NOT_RUN';
 attempts:number;dispatchState:'NOT_DISPATCHED'|'DISPATCHED_UNKNOWN'|'DISPATCHED_ACKNOWLEDGED';httpStatus:number|null;requestId:string|null;
 bodyComplete:boolean;bodyBytes:number|null;jsonReceived:boolean;expectedModel:string|null;observedModel:string|null;responseId:string|null;
 usage:{inputTokens:number;outputTokens:number;totalTokens:number|null}|null;projectionSha256:string|null;captureBinding:string|null;
 estimatedCostUsd:number|null;actualBillingUsd:null;validation:'NOT_RUN'|'HELD'|'VALIDATED';release:'HELD'|'RELEASED';errorCode:string|null;
 terminal:boolean;outcome:Outcome|null;retry:false;fallback:false;commerceOperations:0;
}
export type Event=State&{phase:Phase;sequence:number;previous:string|null;eventSha256:string;observedAt:string;elapsedMs:number};
const nullableString={type:['string','null']};
const stateProperties:any={schemaVersion:{const:'3.0_DETACHED_INTEGRITY'},runtimeSha256:{const:RUNTIME},adapterSha256:{type:'string',pattern:'^[a-f0-9]{64}$'},
 configurationSha256:nullableString,payloadSha256:nullableString,authorizationSha256:nullableString,origin:{enum:['NONE','INJECTED_FAKE_HTTP','REAL_PROVIDER_HTTP']},
 validatorOrigin:{enum:['NOT_RUN','LOCAL_VALIDATION_REPLAY']},controllerRelease:{const:'NOT_RUN'},attempts:{type:'integer',minimum:0,maximum:1},
 dispatchState:{enum:['NOT_DISPATCHED','DISPATCHED_UNKNOWN','DISPATCHED_ACKNOWLEDGED']},httpStatus:{type:['integer','null'],minimum:100,maximum:599},requestId:nullableString,
 bodyComplete:{type:'boolean'},bodyBytes:{type:['integer','null'],minimum:0},jsonReceived:{type:'boolean'},expectedModel:nullableString,observedModel:nullableString,responseId:nullableString,
 usage:{anyOf:[{type:'null'},{type:'object',additionalProperties:false,required:['inputTokens','outputTokens','totalTokens'],properties:{inputTokens:{type:'integer',minimum:0},outputTokens:{type:'integer',minimum:0},totalTokens:{type:['integer','null'],minimum:0}}}]},
 projectionSha256:nullableString,captureBinding:nullableString,estimatedCostUsd:{type:['number','null'],minimum:0},actualBillingUsd:{const:null},validation:{enum:['NOT_RUN','HELD','VALIDATED']},release:{enum:['HELD','RELEASED']},errorCode:nullableString,
 terminal:{type:'boolean'},outcome:{enum:[null,'COMPATIBLE_WITHIN_TESTED_REQUEST','INCOMPATIBLE','INCONCLUSIVE','UNKNOWN_DISPATCH_STATE']},retry:{const:false},fallback:{const:false},commerceOperations:{const:0},
 phase:{enum:['INIT','GATED','DISPATCH','ACK','BODY','JSON','VALIDATION','TERMINAL']},sequence:{type:'integer',minimum:1},previous:nullableString,eventSha256:{type:'string',pattern:'^[a-f0-9]{64}$'},observedAt:{type:'string'},elapsedMs:{type:'number',minimum:0}};
export const eventSchema={$schema:'https://json-schema.org/draft/2020-12/schema',title:'Detached canary evidence event V3',type:'object',additionalProperties:false,required:Object.keys(stateProperties),properties:stateProperties};
/** Validator for the deliberately limited JSON Schema vocabulary used by eventSchema. */
export function validateShape(value:any,s:any=eventSchema):void {
 if(s.anyOf){requireValue(s.anyOf.some((part:any)=>{try{validateShape(value,part);return true;}catch{return false;}}),'SCHEMA_ANY_OF');return;}
 if('const'in s)requireValue(JSON.stringify(value)===JSON.stringify(s.const),'SCHEMA_CONST');
 if(s.enum)requireValue(s.enum.includes(value),'SCHEMA_ENUM');
 if(s.type){const types=Array.isArray(s.type)?s.type:[s.type];requireValue(types.some((t:string)=>t==='null'?value===null:t==='integer'?Number.isSafeInteger(value):t==='object'?value!==null&&typeof value==='object'&&!Array.isArray(value):typeof value===t),'SCHEMA_TYPE');}
 if(typeof value==='number'){requireValue(Number.isFinite(value)&&(s.minimum===undefined||value>=s.minimum)&&(s.maximum===undefined||value<=s.maximum),'SCHEMA_NUMBER');}
 if(typeof value==='string'&&s.pattern)requireValue(new RegExp(s.pattern).test(value),'SCHEMA_PATTERN');
 if(s.properties){requireValue(s.required.every((k:string)=>Object.hasOwn(value,k))&&Object.keys(value).every(k=>k in s.properties),'SCHEMA_FIELDS');for(const [k,v] of Object.entries(value))validateShape(v,s.properties[k]);}
}
const phaseChanges:Record<Phase,readonly (keyof State)[]>={
 INIT:[],
 GATED:['configurationSha256','payloadSha256','authorizationSha256','expectedModel'],
 DISPATCH:['origin','attempts','dispatchState'],
 ACK:['httpStatus','requestId','dispatchState'],
 BODY:['bodyComplete','bodyBytes'],
 JSON:['jsonReceived'],
 VALIDATION:['validatorOrigin','validation','observedModel','responseId','usage','projectionSha256','captureBinding','estimatedCostUsd'],
 TERMINAL:['terminal','outcome','errorCode','release']
};
function validateFactTransition(before:State,after:State,phase:Phase){
 for(const field of Object.keys(stateProperties).filter(k=>!['phase','sequence','previous','eventSha256','observedAt','elapsedMs'].includes(k)) as (keyof State)[]){
  if(!phaseChanges[phase].includes(field))requireValue(digest(before[field])===digest(after[field]),'AUTHORITATIVE_FACT_CHANGED');
 }
}
function eventState(e:Event):State{
 const {phase,sequence,previous,eventSha256,observedAt,elapsedMs,...state}=e;return state;
}
export class Journal {
 #events:Event[]=[];#state:State;#start=performance.now();directory:string|null=null;
 constructor(adapterSha256:string){this.#state={schemaVersion:'3.0_DETACHED_INTEGRITY',runtimeSha256:RUNTIME,adapterSha256,configurationSha256:null,payloadSha256:null,authorizationSha256:null,origin:'NONE',validatorOrigin:'NOT_RUN',controllerRelease:'NOT_RUN',attempts:0,dispatchState:'NOT_DISPATCHED',httpStatus:null,requestId:null,bodyComplete:false,bodyBytes:null,jsonReceived:false,expectedModel:null,observedModel:null,responseId:null,usage:null,projectionSha256:null,captureBinding:null,estimatedCostUsd:null,actualBillingUsd:null,validation:'NOT_RUN',release:'HELD',errorCode:null,terminal:false,outcome:null,retry:false,fallback:false,commerceOperations:0};this.add('INIT');}
 add(phase:Phase,patch:Partial<State>={}){
  requireValue(!this.#state.terminal,'TERMINAL_IMMUTABLE');
  const next={...this.#state,...structuredClone(patch)};validateFactTransition(this.#state,next,phase);
  this.#state=next;
  const body={...this.#state,phase,sequence:this.#events.length+1,previous:this.#events.at(-1)?.eventSha256??null,observedAt:new Date().toISOString(),elapsedMs:performance.now()-this.#start};
  const event={...body,eventSha256:digest(body)};validateShape(event);if(this.directory)persistEvent(this.directory,event.sequence,event);this.#events.push(event);
 }
 export(){return structuredClone(this.#events);}
 last(){return structuredClone(this.#events.at(-1)!);}
}
export interface VerificationContext {configuration:Configuration|null;authorizationSha256:string|null;payloadSha256:string|null;adapterSha256:string;origin:'NONE'|Origin;}
export function verifyEvents(events:Event[],context:VerificationContext){
 requireValue(events.length>=2,'CHAIN_EMPTY');let previous:string|null=null,dispatched=false,ack=false,body=false,json=false,validated=false,terminated=false;let previousPhase:Phase|null=null;
 const allowed:Record<string,Phase[]>={INIT:['GATED','TERMINAL'],GATED:['DISPATCH','TERMINAL'],DISPATCH:['ACK','TERMINAL'],ACK:['BODY','TERMINAL'],BODY:['JSON','TERMINAL'],JSON:['VALIDATION','TERMINAL'],VALIDATION:['TERMINAL']};
 for(const [i,e]of events.entries()){
  validateShape(e);requireValue(!terminated,'EVENT_AFTER_TERMINAL');const {eventSha256,...rest}=e;
  requireValue(Number.isFinite(Date.parse(e.observedAt))&&(i===0||e.elapsedMs>=events[i-1].elapsedMs),'EVENT_TIME');
  requireValue(e.sequence===i+1&&e.previous===previous&&eventSha256===digest(rest),'CHAIN_BINDING');previous=eventSha256;
  requireValue(i===0?e.phase==='INIT':allowed[previousPhase!]?.includes(e.phase),'PHASE_ORDER');previousPhase=e.phase;
  if(i>0){
   validateFactTransition(eventState(events[i-1]),eventState(e),e.phase);
   const wallDelta=Date.parse(e.observedAt)-Date.parse(events[0].observedAt);
   const elapsedDelta=e.elapsedMs-events[0].elapsedMs;
   requireValue(Date.parse(e.observedAt)>=Date.parse(events[i-1].observedAt)&&Math.abs(wallDelta-elapsedDelta)<=100,'CHRONOLOGY_OR_ELAPSED_INCONSISTENT');
  }else{
   const baseline=new Journal(context.adapterSha256).last();
   requireValue(digest(eventState(e))===digest(eventState(baseline)),'INITIAL_FACTS_INVALID');
  }
  requireValue(e.adapterSha256===context.adapterSha256&&e.runtimeSha256===RUNTIME,'SOURCE_BINDING');
  if(e.phase!=='INIT'&&context.configuration){requireValue(e.configurationSha256===digest(context.configuration)&&e.payloadSha256===context.payloadSha256&&e.authorizationSha256===context.authorizationSha256&&e.expectedModel===context.configuration.expectedModel,'AUTHORITY_BINDING');}
  if(e.phase==='DISPATCH'){
   requireValue(!dispatched&&context.configuration,'DISPATCH_PRECONDITIONS');
   requireValue(context.configuration.mode==='DEVELOPMENT_OFFLINE'&&context.origin==='INJECTED_FAKE_HTTP','OFFLINE_ORIGIN_POLICY');
   dispatched=true;
  }
  if(e.phase==='ACK'){requireValue(dispatched&&e.httpStatus!==null,'ACK_PRECONDITIONS');ack=true;}
  if(e.phase==='BODY'){requireValue(ack&&e.bodyComplete,'BODY_PRECONDITIONS');body=true;}
  if(e.phase==='JSON'){requireValue(body&&e.jsonReceived,'JSON_PRECONDITIONS');json=true;}
  if(e.phase==='VALIDATION'){requireValue(json&&e.validatorOrigin==='LOCAL_VALIDATION_REPLAY','VALIDATION_PRECONDITIONS');validated=e.validation==='VALIDATED';}
  requireValue(e.attempts===(dispatched?1:0)&&e.origin===(dispatched?context.origin:'NONE'),'ORIGIN_OR_ATTEMPT');
  requireValue(e.dispatchState===(ack?'DISPATCHED_ACKNOWLEDGED':dispatched?'DISPATCHED_UNKNOWN':'NOT_DISPATCHED')&&e.bodyComplete===body&&e.jsonReceived===json,'OBSERVATION_STATE');
  if(e.usage){requireValue(e.usage.totalTokens===null||e.usage.totalTokens===e.usage.inputTokens+e.usage.outputTokens,'USAGE_ARITHMETIC');}
  const c=context.configuration;
  if(c&&e.bodyBytes!==null)requireValue(e.bodyBytes<=c.maxBodyBytes,'BODY_BOUND');
  if(e.validation==='VALIDATED'){
   requireValue(c&&e.observedModel===c.expectedModel&&e.responseId&&e.requestId&&e.usage&&e.usage.inputTokens<=c.maxInputTokens&&e.usage.outputTokens<=c.maxOutputTokens&&e.projectionSha256,'VALIDATION_FACTS');
   requireValue(e.captureBinding===digest({payloadSha256:c.payloadSha256,projectionSha256:e.projectionSha256,runtimeSha256:RUNTIME,bodyBytes:e.bodyBytes,requestId:e.requestId}),'CAPTURE_BINDING');
   const estimate=(e.usage.inputTokens*c.inputUsdPerMillion+e.usage.outputTokens*c.outputUsdPerMillion)/1e6;
   requireValue(e.estimatedCostUsd===estimate&&estimate<=c.financialCeilingUsd,'COST_ESTIMATE');
  }else requireValue(e.estimatedCostUsd===null,'UNVALIDATED_ESTIMATE');
  if(e.release==='RELEASED')requireValue(validated&&e.outcome==='COMPATIBLE_WITHIN_TESTED_REQUEST'&&e.terminal,'RELEASE_PRECONDITIONS');
  if(e.phase==='TERMINAL'){
   terminated=true;requireValue(e.terminal&&e.outcome!==null,'TERMINAL_REQUIRED');
   if(e.outcome==='COMPATIBLE_WITHIN_TESTED_REQUEST')requireValue(validated&&ack&&body&&json&&e.httpStatus!>=200&&e.httpStatus!<300&&e.release==='RELEASED','COMPATIBLE_PRECONDITIONS');
   if(e.outcome==='UNKNOWN_DISPATCH_STATE')requireValue(dispatched&&!ack,'UNKNOWN_DISPATCH_PRECONDITIONS');
   if(e.outcome==='INCOMPATIBLE')requireValue(ack&&body&&json&&e.validation!=='VALIDATED','INCOMPATIBLE_PRECONDITIONS');
  }else requireValue(!e.terminal&&e.outcome===null&&e.release==='HELD','PREMATURE_TERMINAL');
 }
 requireValue(terminated,'TERMINAL_MISSING');return true;
}
/** External review must supply the signed authority and exact payload, not trust event hashes alone. */
export function verifySignedEvidence(events:Event[],context:VerificationContext,authority:{permit?:import('./contracts').Permit;payload:Uint8Array;trust:import('./contracts').Trust}){
 if(context.configuration){
  const gateTime=Date.parse(events.find(e=>e.phase==='GATED')?.observedAt??'');
  const config=validateGate(context.configuration,authority.permit,authority.payload,authority.trust,gateTime);
  for(const event of events.filter(e=>e.phase==='DISPATCH')){
   requireValue(config.mode==='DEVELOPMENT_OFFLINE'&&authority.permit?.domain==='SYNTHETIC_TEST_AUTHORITY'&&context.origin==='INJECTED_FAKE_HTTP','OFFLINE_SIGNED_ORIGIN_POLICY');
   validateGate(context.configuration,authority.permit,authority.payload,authority.trust,Date.parse(event.observedAt));
  }
  requireValue(digest(config)===digest(context.configuration)&&digest(authority.permit)===context.authorizationSha256&&bytesHash(authority.payload)===context.payloadSha256,'SIGNED_AUTHORITY_BINDING');
 }else requireValue(events.every(e=>e.attempts===0&&e.expectedModel===null&&e.configurationSha256===null&&e.origin==='NONE'),'BLOCKED_PROVENANCE');
 return verifyEvents(events,context);
}
