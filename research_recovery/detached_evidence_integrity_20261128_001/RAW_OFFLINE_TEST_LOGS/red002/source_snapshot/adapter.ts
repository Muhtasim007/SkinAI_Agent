import {validateGate,bytesHash,digest,requireValue,type Permit,type Trust,type Transport,type Configuration} from './contracts';
import {Journal,verifyEvents,type VerificationContext} from './evidence';
import {claimAttempt,persistEvent} from './latch';
import {validateCapture} from './bridge';
import {verifyAdapterSources} from './source_binding';
export interface ExecutionInput {configuration:unknown;permit?:Permit;payload:Uint8Array;trust:Trust;transport:Transport;latchRoot:string;signal:AbortSignal;}
/** Detached canary only. Live mode is unconditionally refused in this development source. */
export async function executeOnce(input:ExecutionInput){
 const adapterSha256=verifyAdapterSources();const j=new Journal(adapterSha256);
 let c:Configuration|null=null;
 const context:VerificationContext={configuration:null,authorizationSha256:null,payloadSha256:null,adapterSha256,origin:'NONE'};
 const finish=(outcome:'COMPATIBLE_WITHIN_TESTED_REQUEST'|'INCOMPATIBLE'|'INCONCLUSIVE'|'UNKNOWN_DISPATCH_STATE',errorCode:string|null=null)=>{
  j.add('TERMINAL',{terminal:true,outcome,errorCode,release:outcome==='COMPATIBLE_WITHIN_TESTED_REQUEST'?'RELEASED':'HELD'});
  const events=j.export();verifyEvents(events,context);return {events,context:structuredClone(context),localDiagnostic:null as unknown};
 };
 const payload=Uint8Array.from(input.payload);
 try{
  c=validateGate(input.configuration,input.permit,payload,input.trust);
  requireValue(c.adapterSha256===adapterSha256,'ADAPTER_AUTHORIZATION_BINDING');
 }catch{return finish('INCONCLUSIVE','PRE_DISPATCH_GATE_BLOCKED');}
 context.configuration=c;context.authorizationSha256=digest(input.permit);context.payloadSha256=bytesHash(payload);
 j.add('GATED',{configurationSha256:digest(c),authorizationSha256:context.authorizationSha256,payloadSha256:c.payloadSha256,expectedModel:c.expectedModel});
 if(c.mode==='LIVE_CANARY'||input.transport.origin!=='INJECTED_FAKE_HTTP')return finish('INCONCLUSIVE','LIVE_EXECUTION_DISABLED');
 if(input.signal.aborted)return finish('INCONCLUSIVE','ABORTED_BEFORE_DISPATCH');
 try{
  j.directory=claimAttempt(input.latchRoot,input.permit!.authorizationId,digest(input.permit));
  for(const event of j.export())persistEvent(j.directory,event.sequence,event);
 }catch{j.directory=null;return finish('INCONCLUSIVE','ATTEMPT_LATCH_BLOCKED');}
 const abort=new AbortController();let active=true;let timer:ReturnType<typeof setTimeout>|undefined;
 let onAbort=()=>{};
 try{
  // Recheck absolute expiry after durable reservation, immediately before possible dispatch.
  requireValue(Date.parse(input.permit!.expiresAt)>Date.now()&&!input.signal.aborted,'EXPIRED_BEFORE_DISPATCH');
  context.origin=input.transport.origin;
  j.add('DISPATCH',{origin:context.origin,attempts:1,dispatchState:'DISPATCHED_UNKNOWN'});
  const work=async()=>{
   const reply=await input.transport.send(payload,abort.signal);requireValue(active,'LATE_COMPLETION');
   requireValue(Number.isInteger(reply.status)&&reply.status>=100&&reply.status<=599,'INVALID_HTTP_ACK');
   const requestId=typeof reply.requestId==='string'&&/^[A-Za-z0-9_.:-]{1,256}$/.test(reply.requestId)&&!/^sk-/i.test(reply.requestId)?reply.requestId:null;
   j.add('ACK',{httpStatus:reply.status,requestId,dispatchState:'DISPATCHED_ACKNOWLEDGED'});
   requireValue(reply.status<300||reply.status>=400,'REDIRECT_DENIED');
   requireValue(reply.contentEncoding===null||reply.contentEncoding.trim().toLowerCase()==='identity','ENCODING_DENIED');
   requireValue(reply.contentType?.split(';')[0].trim().toLowerCase()==='application/json','CONTENT_TYPE_DENIED');
   const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});let text='',size=0;
   for await(const chunk of reply.body){requireValue(active,'LATE_COMPLETION');requireValue(chunk instanceof Uint8Array,'BODY_CHUNK_INVALID');size+=chunk.byteLength;requireValue(size<=c!.maxBodyBytes,'BODY_LIMIT');text+=decoder.decode(chunk,{stream:true});}
   text+=decoder.decode();if(text.charCodeAt(0)===0xfeff)text=text.slice(1);requireValue(active,'LATE_COMPLETION');
   j.add('BODY',{bodyComplete:true,bodyBytes:size});
   try{JSON.parse(text);}catch{return {outcome:'INCONCLUSIVE' as const,code:'MALFORMED_JSON',diagnostic:null};}
   j.add('JSON',{jsonReceived:true});
   if(reply.status<200||reply.status>=300)return {outcome:'INCONCLUSIVE' as const,code:'HTTP_NON_SUCCESS',diagnostic:null};
   const validation=await validateCapture(text,reply.status,requestId,payload,c!,size);requireValue(active,'LATE_COMPLETION');
   const estimatedCostUsd=validation.usage?(validation.usage.inputTokens*c!.inputUsdPerMillion+validation.usage.outputTokens*c!.outputUsdPerMillion)/1e6:null;
   j.add('VALIDATION',{validatorOrigin:'LOCAL_VALIDATION_REPLAY',validation:validation.accepted?'VALIDATED':'HELD',observedModel:validation.observedModel,responseId:validation.responseId,usage:validation.usage,projectionSha256:validation.projectionSha256,captureBinding:validation.captureBinding,estimatedCostUsd});
   return {outcome:validation.accepted?'COMPATIBLE_WITHIN_TESTED_REQUEST' as const:validation.inconclusive?'INCONCLUSIVE' as const:'INCOMPATIBLE' as const,code:validation.code,diagnostic:validation.diagnostic};
  };
  const result=await Promise.race([work(),new Promise<never>((_,reject)=>{
   onAbort=()=>{active=false;abort.abort();reject(Error('CANCELLED_OR_TIMEOUT'));};
   input.signal.addEventListener('abort',onAbort,{once:true});if(input.signal.aborted)onAbort();timer=setTimeout(onAbort,c!.timeoutMs);
  })]);
  active=false;const answer=finish(result.outcome,result.code);answer.localDiagnostic=result.diagnostic;return answer;
 }catch{
  active=false;abort.abort();const state=j.last();return finish(state.attempts===1&&state.httpStatus===null?'UNKNOWN_DISPATCH_STATE':'INCONCLUSIVE','TRANSPORT_OR_CAPTURE_STOPPED');
 }finally{active=false;abort.abort();if(timer)clearTimeout(timer);input.signal.removeEventListener('abort',onAbort);}
}
