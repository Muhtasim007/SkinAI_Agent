// DEVELOPMENT_OFFLINE. Script-only cancellable transport; no SDK, credential or live port.
import {Script,type ScriptType} from './contracts';
import {clone} from './store';
export class FixtureTransport{
  #index=0;
  constructor(readonly fixture:ScriptType){Script.parse(fixture);}
  async respond(_publicEnvelope:unknown,signal:AbortSignal){
    const step=clone(this.fixture.steps[this.#index++]);if(!step)throw Error('FIXTURE_EXHAUSTED_NO_RETRY');
    if(step.delayMs)await new Promise<void>((resolve,reject)=>{const timer=setTimeout(resolve,step.delayMs);signal.addEventListener('abort',()=>{clearTimeout(timer);reject(Error('TIMEOUT'));},{once:true});});
    if(signal.aborted)throw Error('TIMEOUT');
    if(step.error)throw Object.assign(Error(step.error==='TRANSPORT'?'Connection error.':'Timeout'),{code:step.error==='TRANSPORT'?'MODEL_TRANSPORT_FAILURE':'MODEL_TIMEOUT'});
    return step;
  }
}
export async function withDeadline<T>(fn:(signal:AbortSignal)=>Promise<T>,ms:number):Promise<T>{
  const abort=new AbortController();let timer:ReturnType<typeof setTimeout>|undefined;
  try{return await Promise.race([fn(abort.signal),new Promise<T>((_,reject)=>{timer=setTimeout(()=>{abort.abort();reject(Object.assign(Error('Timeout'),{code:'MODEL_TIMEOUT'}));},ms);})]);}
  finally{if(timer)clearTimeout(timer);}
}
