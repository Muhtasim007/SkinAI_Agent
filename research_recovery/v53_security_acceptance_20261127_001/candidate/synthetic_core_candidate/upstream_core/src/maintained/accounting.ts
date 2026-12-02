import { createHash } from 'node:crypto';

export type Usage = { input_tokens:number; output_tokens:number; total_tokens:number };
export type Limits = { max_requests:number; max_input_tokens_per_call:number; max_output_tokens_per_call:number;
  max_input_tokens_total:number; max_output_tokens_total:number; max_total_tokens:number; max_request_bytes:number; timeout_ms:number };
export type Financial = { ceiling_usd:number; input_microusd_per_token:number; output_microusd_per_token:number };
export type Allocation = { dispatchId:string; bytes:number; input:number; output:number; cost:number };
export type Entry = { id:string; bytes:number; input:number; output:number; usage:Usage|null;
  usageState:'PENDING'|'AVAILABLE'|'UNKNOWN'; billing:{microusd:number; evidenceId:string}|null };
export type Checkpoint = { version:'full-allocation-ledger-v1'; maxRequests:number; limits:Limits; financial:Financial|null;
  entries:Entry[]; totals:ReturnType<typeof totals>; binding:string };
const sha=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const integer=(v:number)=>Number.isSafeInteger(v)&&v>=0;
const copy=<T>(v:T):T=>JSON.parse(JSON.stringify(v)) as T;
export function validUsage(v:unknown):v is Usage {
  if(!v||typeof v!=='object')return false;
  const u=v as Usage;return integer(u.input_tokens)&&integer(u.output_tokens)&&integer(u.total_tokens)&&u.total_tokens===u.input_tokens+u.output_tokens;
}
export function totals(entries:readonly Entry[], financial:Financial|null) {
  const reservedInput=entries.reduce((n,e)=>n+e.input,0),reservedOutput=entries.reduce((n,e)=>n+e.output,0);
  const known=entries.flatMap(e=>e.usage?[e.usage]:[]);
  const input=known.reduce((n,u)=>n+u.input_tokens,0),output=known.reduce((n,u)=>n+u.output_tokens,0);
  const missing=entries.filter(e=>e.usageState==='UNKNOWN').length,pending=entries.filter(e=>e.usageState==='PENDING').length;
  const complete=entries.length>0&&known.length===entries.length;
  return {requests:entries.length,reservedInput,reservedOutput,input,output,missing,pending,
    usageStatus:missing?'MISSING_OR_PARTIAL':pending?'PENDING':entries.length?'AVAILABLE':'NO_REQUEST',
    reservedCostMicrousd:financial?reservedInput*financial.input_microusd_per_token+reservedOutput*financial.output_microusd_per_token:0,
    exposedCostMicrousd:financial?input*financial.input_microusd_per_token+output*financial.output_microusd_per_token:0,
    actualCompleteUsage:complete?{input_tokens:input,output_tokens:output,total_tokens:input+output}:null,
    actualProviderBillingMicrousd:entries.length&&entries.every(e=>e.billing!==null)?entries.reduce((n,e)=>n+e.billing!.microusd,0):null};
}
export class FullReservationMeter {
  #entries:Entry[]=[];
  halted=false;
  constructor(readonly maxRequests:number, readonly limits:Limits,readonly financial?:Financial) {
    if(!integer(maxRequests)||!maxRequests||Object.values(limits).some(v=>!integer(v)||!v))throw Error('EXPLICIT_POSITIVE_BUDGETS_REQUIRED');
    if(financial&&(!Number.isFinite(financial.ceiling_usd)||financial.ceiling_usd<=0||
      !integer(financial.input_microusd_per_token)||!integer(financial.output_microusd_per_token)))throw Error('INVALID_FINANCIAL_METER');
    this.limits=Object.freeze(copy(limits));
    this.financial=financial?Object.freeze(copy(financial)):undefined;
  }
  get state(){return totals(this.#entries,this.financial??null);}
  get requests(){return this.state.requests;}
  get reservedInput(){return this.state.reservedInput;}
  get reservedOutput(){return this.state.reservedOutput;}
  get reservedCostMicrousd(){return this.state.reservedCostMicrousd;}
  get input(){return this.state.input;}
  get output(){return this.state.output;}
  get exposedCostMicrousd(){return this.state.exposedCostMicrousd;}
  get usageStatus(){return this.state.usageStatus;}
  allocate(body:unknown,perCall:Limits):Allocation {
    if(this.halted||this.requests>=this.maxRequests)throw Error('MODEL_REQUEST_BUDGET_EXHAUSTED');
    const bytes=Buffer.byteLength(JSON.stringify(body)),input=bytes+1024,output=perCall.max_output_tokens_per_call;
    if(!integer(output)||output<16||bytes>perCall.max_request_bytes||input>perCall.max_input_tokens_per_call||
      input>this.limits.max_input_tokens_per_call||output>this.limits.max_output_tokens_per_call||
      this.reservedInput+input>this.limits.max_input_tokens_total||this.reservedOutput+output>this.limits.max_output_tokens_total||
      this.reservedInput+this.reservedOutput+input+output>this.limits.max_total_tokens)throw Error('INPUT_OR_REQUEST_BUDGET_EXHAUSTED');
    const cost=this.financial?input*this.financial.input_microusd_per_token+output*this.financial.output_microusd_per_token:0;
    if(this.financial&&this.reservedCostMicrousd+cost>Math.floor(this.financial.ceiling_usd*1e6))throw Error('FINANCIAL_CEILING_EXHAUSTED');
    let sequence=this.requests+1;
    while(this.#entries.some(e=>e.id==='allocation-'+sequence))sequence++;
    const dispatchId='allocation-'+sequence;
    this.#entries.push({id:dispatchId,bytes,input,output,usage:null,usageState:'PENDING',billing:null});
    return Object.freeze({dispatchId,bytes,input,output,cost});
  }
  settle(usage:Usage,allocation:Allocation) {
    const e=this.#entries.find(e=>e.id===allocation.dispatchId);
    if(!e||e.usageState!=='PENDING'||e.input!==allocation.input||e.output!==allocation.output)throw Error('ALLOCATION_NOT_PENDING');
    if(!validUsage(usage))throw Error('MODEL_USAGE_UNAVAILABLE_OR_INVALID');
    e.usage=copy(usage);e.usageState='AVAILABLE';
    if(usage.input_tokens>e.input||usage.output_tokens>e.output)throw Error('PROVIDER_USAGE_EXCEEDS_ALLOCATION');
    // Full allocations never shrink or become exposed usage.
  }
  markUnknown(allocation:Allocation) {
    const e=this.#entries.find(e=>e.id===allocation.dispatchId);
    if(!e)throw Error('ALLOCATION_NOT_FOUND');
    if(e.usageState==='PENDING')e.usageState='UNKNOWN'; // preserve already exposed usage
  }
  recordBilling(id:string,billing:NonNullable<Entry['billing']>) {
    const e=this.#entries.find(e=>e.id===id);
    if(!e||!integer(billing.microusd)||!billing.evidenceId||e.billing)throw Error('INVALID_OR_DUPLICATE_BILLING_EVIDENCE');
    e.billing=copy(billing);
  }
  checkpoint():Checkpoint {
    const base={version:'full-allocation-ledger-v1' as const,maxRequests:this.maxRequests,limits:this.limits,
      financial:this.financial??null,entries:copy(this.#entries),totals:this.state};
    return {...copy(base),binding:sha(base)};
  }
  static resume(checkpoint:Checkpoint):FullReservationMeter {
    const {binding,...base}=checkpoint;
    if(base.version!=='full-allocation-ledger-v1'||binding!==sha(base)||!Array.isArray(base.entries)||
      JSON.stringify(base.totals)!==JSON.stringify(totals(base.entries,base.financial)))throw Error('CONTINUATION_LEDGER_BINDING_MISMATCH');
    const m=new FullReservationMeter(base.maxRequests,base.limits,base.financial??undefined),ids=new Set<string>();
    for(const e of base.entries){
      if(!e.id||ids.has(e.id)||![e.bytes,e.input,e.output].every(integer)||e.input<e.bytes||!e.output||
        e.bytes>m.limits.max_request_bytes||e.input>m.limits.max_input_tokens_per_call||e.output>m.limits.max_output_tokens_per_call||
        !['AVAILABLE','UNKNOWN'].includes(e.usageState)||(e.usageState==='AVAILABLE'?!validUsage(e.usage)||e.usage.input_tokens>e.input||e.usage.output_tokens>e.output:e.usage!==null)||
        e.billing&&(!integer(e.billing.microusd)||!e.billing.evidenceId))throw Error('INVALID_OR_UNFINISHED_CONTINUATION_LEDGER');
      ids.add(e.id);
    }
    m.#entries=copy(base.entries);
    if(m.requests>m.maxRequests||m.reservedInput>m.limits.max_input_tokens_total||m.reservedOutput>m.limits.max_output_tokens_total||
      m.reservedInput+m.reservedOutput>m.limits.max_total_tokens||m.financial&&m.reservedCostMicrousd>Math.floor(m.financial.ceiling_usd*1e6))throw Error('CONTINUATION_BUDGET_EXHAUSTED');
    return m;
  }
}
/** Explicit migration of allocation evidence; never reconstruct unknown usage from reservations. */
export function checkpointFromAllocations(entries:Entry[],maxRequests:number,limits:Limits,financial:Financial):Checkpoint {
  const base={version:'full-allocation-ledger-v1' as const,maxRequests,limits,financial,entries:copy(entries),totals:totals(entries,financial)};
  const checkpoint={...base,binding:sha(base)};FullReservationMeter.resume(checkpoint);return checkpoint;
}
