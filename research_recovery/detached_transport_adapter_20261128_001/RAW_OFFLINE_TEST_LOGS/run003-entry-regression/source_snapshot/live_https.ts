import https from 'node:https';
import {ENDPOINT,requireValue,type Transport,type Reply} from './contracts';
/** Shipping boundary is unconditionally disabled. There is no enable flag or credential loader. */
export class DisabledLiveHttpsTransport implements Transport {
 readonly origin='REAL_PROVIDER_HTTP' as const;
 constructor(private readonly credential:()=>Promise<string>){}
 async send(_bytes:Uint8Array,_signal:AbortSignal):Promise<Reply>{throw Error('LIVE_DISPATCH_DISABLED');}
 /** Reviewable HTTPS implementation. Unreachable from public send in this source version. */
 private async requestOnce(bytes:Uint8Array,signal:AbortSignal):Promise<Reply>{
  requireValue(!signal.aborted,'ABORTED_BEFORE_DISPATCH');
  const credential=await this.credential();
  requireValue(!signal.aborted,'ABORTED_BEFORE_DISPATCH');
  requireValue(typeof credential==='string'&&credential.length>0&&!/[\r\n]/.test(credential),'CREDENTIAL_INVALID');
  return new Promise((resolve,reject)=>{
   const request=https.request(ENDPOINT,{method:'POST',agent:false,rejectUnauthorized:true,minVersion:'TLSv1.2',signal,
    headers:{Authorization:'Bearer '+credential,'Content-Type':'application/json','Accept':'application/json','Accept-Encoding':'identity','Content-Length':bytes.byteLength}},response=>{
     response.on('error',()=>{});
     resolve({status:response.statusCode??0,requestId:typeof response.headers['x-request-id']==='string'?response.headers['x-request-id']:null,
      contentEncoding:typeof response.headers['content-encoding']==='string'?response.headers['content-encoding']:null,
      contentType:typeof response.headers['content-type']==='string'?response.headers['content-type']:null,body:response});
   });
   request.once('error',()=>reject(Error('HTTP_TRANSPORT_FAILURE')));
   request.end(bytes);
  });
 }
}
