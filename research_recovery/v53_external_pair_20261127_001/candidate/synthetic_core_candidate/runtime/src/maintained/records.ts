import {mkdirSync,writeFileSync,readFileSync,readdirSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
export const canonical=(x:any):string=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
export const hash=(x:any)=>createHash('sha256').update(canonical(x)).digest('hex');
export class AppendRecords {
 constructor(readonly dir:string){mkdirSync(dir,{recursive:true,mode:0o700});this.verify();}
 all(){return readdirSync(this.dir).filter(f=>/^\d{6}\.json$/.test(f)).sort().map(f=>JSON.parse(readFileSync(this.dir+'/'+f,'utf8')));}
 verify(){let previous='0'.repeat(64),n=0;for(const r of this.all()){const {binding,...body}=r;if(body.sequence!==++n||body.previous!==previous||binding!==hash(body))throw Error('APPEND_CHAIN_INVALID');previous=binding;}return {records:n,head:previous,valid:true};}
 append(kind:string,payload:any){const v=this.verify();const body={sequence:v.records+1,previous:v.head,id:randomUUID(),time:new Date().toISOString(),kind,payload:JSON.parse(JSON.stringify(payload))};const record={...body,binding:hash(body)};writeFileSync(this.dir+'/'+String(body.sequence).padStart(6,'0')+'.json',JSON.stringify(record,null,2)+'\n',{flag:'wx',mode:0o600});return record;}
}
