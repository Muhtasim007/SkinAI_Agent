// DEVELOPMENT_OFFLINE arm worker. Imports no reference/scorer/batch modules.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {WorkerJob,publicSafety} from './contracts';
import {verifySources,sharedConfig,ROOT} from './bindings';
import {executeObservation} from '../runtime/src/engine';
import {DisabledProviderAdapter} from '../runtime/src/provider-adapter';
import {IsolatedNativeMappedStagePort} from './native_mapping';
import {ResponsesSessionCandidate} from './wire_session';
import {ImmutableOfflineTransport} from './transport_boundary';
import {ObservedLocalClock,FixtureClock} from '../runtime/src/store';
import {FullReservationMeter} from '../runtime/src/maintained/accounting';
import {hash} from '../runtime/src/maintained/records';
import {install,denied} from '../runtime/src/offline-guard';
install();
try{
 process.stderr.write('OFFLINE_PHASE_INPUT\n');
 const text=readFileSync(0,'utf8');if(Buffer.byteLength(text)>1048576)throw Error('INPUT_LIMIT');
 const raw=JSON.parse(text);publicSafety(raw);const j=WorkerJob.parse(raw);process.stderr.write('OFFLINE_PHASE_SOURCE\n');const lock=verifySources();
 if(j.sourceSha256!==lock.runnerSourceSha256)throw Error('JOB_SOURCE_MISMATCH');
 const config=sharedConfig(j.catalog),row={mode:'DEVELOPMENT_OFFLINE' as const,index:j.index,rowId:j.observationToken,rootId:j.rootToken,arm:j.arm,
 user:j.observationToken+'@synthetic.invalid',session:'session-'+j.observationToken,rootHash:hash(j.publicTask),
 referenceHash:hash('NO_PRIVATE_REFERENCE_LOADED'),operatorBlock:'UNASSIGNED_DEVELOPMENT_ONLY' as const,timeBlock:'DEVELOPMENT_ONLY' as const};
 const backend=new IsolatedNativeMappedStagePort(join(ROOT,'artifacts',j.stateDirectory),row,j.catalog,j.publicTask,j.fault,j.fault==='STALE_RECEIPT'?new FixtureClock():new ObservedLocalClock());
 const transport=j.adapter==='OFFLINE_WIRE_CONTROL'?new ImmutableOfflineTransport(j.developmentControls!.steps):null;
 const adapter=transport?new ResponsesSessionCandidate(j.arm,j.publicTask,config,j.provisionalModel,transport,backend):new DisabledProviderAdapter();
 const meter=new FullReservationMeter(config.limits.max_requests,config.limits,config.financial),events:any[]=[];
 const startedAt=new Date().toISOString();
 process.stderr.write('OFFLINE_PHASE_ENGINE\n');
 const observation=await executeObservation({row,task:j.publicTask,catalog:j.catalog,fault:j.fault,
  adapter,backend,dir:join(ROOT,'artifacts',j.stateDirectory),config,meter,
  emit:(kind,payload)=>events.push({kind,payload,observedAt:new Date().toISOString(),monotonicMs:performance.now()})});
 process.stderr.write('OFFLINE_PHASE_EXPORT\n');
 process.stdout.write(JSON.stringify({mode:'DEVELOPMENT_OFFLINE',recordClass:'EXECUTED_CORE_ENGINEERING_OBSERVATION_NOT_PROSPECTIVE',
  startedAt,endedAt:new Date().toISOString(),manifestSha256:j.manifestSha256,observation,events,reservationLedger:meter.checkpoint(),
  nativeContractMapping:backend.nativeCompatibility,nativeSessionAuthenticated:false,scopeCandidate:'SYNTHETIC_CORE_STAGE_ONLY',PILOT_READY:false,wireSession:adapter instanceof ResponsesSessionCandidate?adapter.status():null,transportControlStatus:transport?.status()??null,providerDispatches:0,modelIdentity:null,providerUsage:null,providerBilling:null,networkAttempts:denied.count})+'\n');
}catch(e){const message=e instanceof Error?e.message:'';
 process.stdout.write(JSON.stringify({error:'WORKER_REJECTED_BEFORE_EXPORT',reason:/^[A-Z_]+$/.test(message)?message:'LOCAL_INPUT_OR_FILESYSTEM_REJECTED',providerDispatches:0})+'\n');process.exitCode=2;}
