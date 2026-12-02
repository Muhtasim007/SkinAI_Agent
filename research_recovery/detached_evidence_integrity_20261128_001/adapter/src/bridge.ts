import {ResponseBoundaryV53,recognizeBoundaryFailure} from '../frozen_validator/src/response_boundary';
import {requireValue,digest,RUNTIME,type Configuration} from './contracts';
const safeId=(v:unknown)=>typeof v==='string'&&/^[A-Za-z0-9_.:-]{1,256}$/.test(v)&&!/^sk-/i.test(v)?v:null;
/** captureBinding covers safe projection and capture metadata only, never exact response bytes.
 * One in-memory replay into the unchanged validator. No network or controller is imported. */
export async function validateCapture(text:string,status:number,requestId:string|null,payload:Uint8Array,c:Configuration,capturedBytes:number){
 const request=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(payload));
 const boundary=new ResponseBoundaryV53(async()=>({status,requestId,body:new Response(text).body}),{
  expectedModel:c.expectedModel,maxBodyBytes:c.maxBodyBytes,maxInputTokens:c.maxInputTokens,maxOutputTokens:c.maxOutputTokens,maxCalls:1,timeoutMs:c.timeoutMs});
 let accepted=false;
 try{const reply=await boundary.send(request,new AbortController().signal);requireValue(reply.response.output.every((v:any)=>v.type!=='function_call'),'CANARY_TOOL_NOT_ALLOWED');accepted=true;}
 catch(error){if(!recognizeBoundaryFailure(error))throw Error('LOCAL_VALIDATOR_FAILURE');}
 const evidence=boundary.snapshot();
 const raw=JSON.parse(text);
 const code=evidence.reasonCode;
 // Missing usage is inconclusive. Present malformed/inconsistent usage remains an incompatibility.
 const missingUsage=!raw.usage||raw.usage.input_tokens===undefined||raw.usage.output_tokens===undefined;
 const usage=accepted?{inputTokens:raw.usage.input_tokens,outputTokens:raw.usage.output_tokens,totalTokens:raw.usage.total_tokens??null}:null;
 const projectionSha256=accepted?evidence.publicProjectionSha256:null;
 return {accepted,inconclusive:missingUsage||raw.status==='incomplete'||requestId===null,observedModel:safeId(raw.model),responseId:safeId(raw.id),usage,projectionSha256,
  captureBinding:accepted?digest({payloadSha256:c.payloadSha256,projectionSha256,runtimeSha256:RUNTIME,bodyBytes:capturedBytes,requestId}):null,
  // Export only the frozen validator's bounded diagnostic states, never its response DTO or opaque items.
  diagnostic:{origin:'LOCAL_VALIDATION_REPLAY',validatorOrigin:'INJECTED_FAKE_HTTP',envelopeOrigin:'IMMUTABLE_OFFLINE_CONTROL',httpAcknowledgement:evidence.httpAcknowledgement,jsonReceipt:evidence.jsonReceipt,modelValidation:evidence.modelValidation,shapeSha256:evidence.shapeSha256,reasonCode:code},code:accepted?null:'RESPONSE_CONTRACT_HELD'};
}
