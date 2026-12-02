// DEVELOPMENT_OFFLINE only. No final/prospective mode or provider implementation.
import {install} from './offline-guard';install();
import {readFileSync} from 'node:fs';
import {Config,Batch,Catalog,MODE} from './contracts';
import {BatchRunner} from './batch';
const [input,dir]=Bun.argv.slice(2);if(!input||!dir)throw Error('Explicit DEVELOPMENT_OFFLINE input and new output directory required');
const v=JSON.parse(readFileSync(input,'utf8'));if(v.mode!==MODE||Object.keys(v).sort().join(',')!=='catalog,config,mode,schedule')throw Error('OFFLINE_EXPLICIT_INPUT_ONLY');
const result=await new BatchRunner(dir,Config.parse(v.config),Batch.parse(v.schedule),Catalog.parse(v.catalog)).run();console.log(JSON.stringify(result,null,2));
