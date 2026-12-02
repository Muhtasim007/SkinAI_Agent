import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {bytesHash,digest,requireValue} from './contracts';
export function verifyAdapterSources(){
 const root=join(import.meta.dir,'..');
 const manifest=JSON.parse(readFileSync(join(root,'SOURCE_BINDING.json'),'utf8'));
 requireValue(digest(manifest.entries)===manifest.aggregate,'ADAPTER_SOURCE_BINDING');
 for(const e of manifest.entries){requireValue(!e.path.includes('..')&&!e.path.startsWith('/'),'SOURCE_PATH');requireValue(bytesHash(readFileSync(join(root,e.path)))===e.sha256,'SOURCE_CHANGED');}
 return manifest.aggregate as string;
}
