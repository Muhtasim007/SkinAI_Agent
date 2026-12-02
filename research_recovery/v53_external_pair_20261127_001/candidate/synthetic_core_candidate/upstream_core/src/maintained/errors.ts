export type FailureKind='TRANSPORT'|'AUTH'|'QUOTA'|'MODEL_IDENTITY'|'SETTINGS'|'BUDGET'|'UNKNOWN_MUTATION_STATE'|'UNKNOWN';
export class RunnerError extends Error {
  constructor(readonly code:string, message=code){super(message);this.name='RunnerError';}
}
export type Disposition={kind:FailureKind;stop:boolean;retry:false;external_blocker:string|null};
/** Port of phase-016 value-only classification: never inspect nullable metadata key names. */
function errorValues(x:unknown,seen=new Set<object>()):string[] {
  if(!x||typeof x!=='object'||seen.has(x))return [];
  seen.add(x);const values:string[]=[];
  for(const [k,v]of Object.entries(x)){
    if(['code','message','reason'].includes(k)&&typeof v==='string')values.push(v);
    else if(v&&typeof v==='object')values.push(...errorValues(v,seen));
  }
  // Error.message is non-enumerable, unlike a captured JSON payload.
  if(x instanceof Error)values.push(x.message);
  return values;
}
export function normalizeFailure(error:unknown) {
  const e=error&&typeof error==='object'?error as Record<string,unknown>:{};
  const provider=e.provider_error&&typeof e.provider_error==='object'?e.provider_error as Record<string,unknown>:e;
  const metadata=provider.gateway_metadata&&typeof provider.gateway_metadata==='object'?provider.gateway_metadata as Record<string,unknown>:{};
  const status=provider.status??metadata.http_status;
  return {code:typeof e.code==='string'?e.code:null,message:typeof provider.message==='string'?provider.message:error instanceof Error?error.message:null,
    http_status:Number.isInteger(status)&&Number(status)>=100&&Number(status)<=599?Number(status):null,
    request_id:typeof provider.request_id==='string'?provider.request_id:typeof metadata.gateway_request_id==='string'?metadata.gateway_request_id:null,
    response_id:typeof metadata.response_id==='string'?metadata.response_id:null,
    returned_model:typeof metadata.returned_model==='string'?metadata.returned_model:null,
    service_tier:typeof metadata.service_tier==='string'?metadata.service_tier:null,
    usage:metadata.usage??null};
}
export function failureDisposition(error:unknown):Disposition {
  const text=errorValues(error).join(' '),status=normalizeFailure(error).http_status;
  const result=(kind:FailureKind,stop:boolean,external_blocker:string|null):Disposition=>({kind,stop,retry:false,external_blocker});
  if(status===402||/insufficient_(?:quota|credit)|(?:quota|credit).{0,50}(?:insufficient|exhausted)|(?:insufficient|exhausted).{0,50}(?:quota|credit)/i.test(text))return result('QUOTA',true,'OPENAI_CREDIT_OR_QUOTA_INSUFFICIENT');
  if(status===401||status===403)return result('AUTH',true,status===401?'OPENAI_API_KEY_REJECTED':'OPENAI_PROJECT_ACCESS_DENIED');
  if(/UNKNOWN_MUTATION|TRANSACTION.*RETRY/i.test(text))return result('UNKNOWN_MUTATION_STATE',true,'UNKNOWN_MUTATION_STATE');
  if(/MODEL_IDENTITY_MISMATCH|MODEL_IDENTITY_UNAVAILABLE/i.test(text))return result('MODEL_IDENTITY',true,'MODEL_IDENTITY_GATE');
  if(/RETURNED_SETTING|REASONING_SETTING|SERVICE_TIER/i.test(text))return result('SETTINGS',true,'RETURNED_SETTING_GATE');
  if(/BUDGET_EXHAUSTED|BUDGET_FAILURE|CEILING_EXHAUSTED|EXCEEDS_ALLOCATION|model_budget_blocked/i.test(text))return result('BUDGET',true,'BUDGET_GATE');
  if(/MODEL_TRANSPORT_FAILURE|MODEL_TIMEOUT|Connection error\.|Timeout|connection|timeout/i.test(text))return result('TRANSPORT',false,null);
  // Unknown failures require explicit review; row advance additionally needs known state.
  return result('UNKNOWN',true,'UNCLASSIFIED_FAILURE');
}
