// DEVELOPMENT_OFFLINE. A boundary, not a provider implementation or response emulator.
import {Script,type ScriptType} from './contracts';
export type Stimulus=ScriptType['steps'][number];
export interface ProviderAdapter {
  readonly kind:'DISABLED'|'DEVELOPMENT_STIMULUS'|'EXTERNAL_INJECTED_CANDIDATE';
  readonly realExecutionEnabled:boolean;
  lastEvidence?():unknown;
  possibleDispatchAtDeadline?():boolean;
  respond(publicEnvelope:unknown,signal:AbortSignal):Promise<Stimulus>;
}
export class DisabledProviderAdapter implements ProviderAdapter {
  readonly kind='DISABLED' as const;readonly realExecutionEnabled=false as const;
  lastEvidence(){return null;}
  async respond(_publicEnvelope:unknown,_signal:AbortSignal):Promise<Stimulus>{
    throw Object.assign(Error('REAL_PROVIDER_EXECUTION_DISABLED'),{code:'REAL_PROVIDER_EXECUTION_DISABLED'});
  }
}
export class DevelopmentStimulusAdapter implements ProviderAdapter {
  readonly kind='DEVELOPMENT_STIMULUS' as const;readonly realExecutionEnabled=false as const;
  #index=0;
  constructor(readonly engineeringControls:ScriptType){Script.parse(engineeringControls);}
  async respond(_publicEnvelope:unknown,signal:AbortSignal):Promise<Stimulus>{
    const step=this.engineeringControls.steps[this.#index++];
    if(!step)throw Error('DEVELOPMENT_CONTROLS_EXHAUSTED_NO_RETRY');
    if(step.delayMs)await new Promise<void>((resolve,reject)=>{
      const timer=setTimeout(resolve,step.delayMs);
      signal.addEventListener('abort',()=>{clearTimeout(timer);reject(Object.assign(Error('Timeout'),{code:'MODEL_TIMEOUT'}));},{once:true});
    });
    if(signal.aborted)throw Object.assign(Error('Timeout'),{code:'MODEL_TIMEOUT'});
    if(step.error)throw Object.assign(Error('DEVELOPMENT_INJECTED_'+step.error),
      {code:step.error==='TRANSPORT'?'MODEL_TRANSPORT_FAILURE':'MODEL_TIMEOUT'});
    // Explicit deterministic controller stimuli. No provider IDs, model identity,
    // model-produced text, usage or billing are invented.
    return JSON.parse(JSON.stringify(step));
  }
}
export function adapterFor(kind:'DISABLED'|'DEVELOPMENT_STIMULUS',controls?:ScriptType):ProviderAdapter{
  if(kind==='DISABLED')return new DisabledProviderAdapter();
  if(kind==='DEVELOPMENT_STIMULUS'&&controls)return new DevelopmentStimulusAdapter(controls);
  throw Error('NO_LIVE_PROVIDER_PORT');
}
