// DEVELOPMENT_OFFLINE source candidate; no HTTP or credential dependency.
import {DispatchFailure,type TransportBoundary} from './transport_boundary';
export async function sendOnce(port:TransportBoundary,request:unknown,outer:AbortSignal,timeoutMs:number){
 if(!Number.isSafeInteger(timeoutMs)||timeoutMs<=0||outer.aborted)throw new DispatchFailure('NOT_DISPATCHED','EXTERNAL_DEADLINE_NOT_ENTERED');
 const controller=new AbortController();let timer:ReturnType<typeof setTimeout>|undefined;
 let abort=()=>{};
 try{
  // Invoking the supplied capability means dispatch may have occurred. Neither
  // abort nor timeout proves absence of receipt, tokens, billing or side effects.
  return await Promise.race([port.send(request,controller.signal),new Promise<never>((_,reject)=>{
   abort=()=>{controller.abort();reject(new DispatchFailure('DISPATCHED_UNKNOWN','EXTERNAL_DEADLINE_AFTER_POSSIBLE_DISPATCH'));};
   outer.addEventListener('abort',abort,{once:true});if(outer.aborted)abort();
   timer=setTimeout(abort,timeoutMs);
  })]);
 }finally{if(timer)clearTimeout(timer);outer.removeEventListener('abort',abort);}
}
