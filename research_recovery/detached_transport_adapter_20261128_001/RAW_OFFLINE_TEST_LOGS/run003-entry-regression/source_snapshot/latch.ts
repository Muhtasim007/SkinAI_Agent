import {mkdirSync,openSync,closeSync,fsyncSync,writeFileSync,lstatSync,realpathSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {requireValue} from './contracts';
function syncDirectory(path:string){const fd=openSync(path,'r');try{fsyncSync(fd);}finally{closeSync(fd);}}
export function claimAttempt(root:string,id:string,binding:string){
 requireValue(/^[a-zA-Z0-9_-]{1,80}$/.test(id),'LATCH_ID_INVALID');
 requireValue(lstatSync(root).isDirectory()&&!lstatSync(root).isSymbolicLink()&&realpathSync(root)===resolve(root),'LATCH_ROOT_INVALID');
 const directory=join(root,id);
 mkdirSync(directory,{mode:0o700}); // Existing, partial or completed attempts all block reuse.
 syncDirectory(root);
 const fd=openSync(join(directory,'attempt.json'),'wx',0o600);
 try{writeFileSync(fd,JSON.stringify({binding,status:'ATTEMPT_CLAIMED'}));fsyncSync(fd);}finally{closeSync(fd);}
 syncDirectory(directory);
 return directory;
}
export function persistEvent(directory:string,sequence:number,event:unknown){
 const fd=openSync(join(directory,String(sequence).padStart(4,'0')+'.json'),'wx',0o600);
 try{writeFileSync(fd,JSON.stringify(event));fsyncSync(fd);}finally{closeSync(fd);}
 syncDirectory(directory);
}
