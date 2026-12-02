import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {buildExternallyInjectedPairCandidate} from '../synthetic_core_candidate/src/external_injection_candidate';
import {ResponsesSessionCandidate} from '../src/controller_session_v5_3';
import {ROOT,sharedConfig} from '../synthetic_core_candidate/src/bindings';
import {IsolatedNativeMappedStagePort} from '../synthetic_core_candidate/src/native_mapping';
import {hash} from '../synthetic_core_candidate/runtime/src/maintained/records';
import {FixtureClock} from '../synthetic_core_candidate/runtime/src/store';
const task={mode:'DEVELOPMENT_OFFLINE' as const,message:'Read catalog information.'};
const shared=sharedConfig([]);
function port(arm:'C*'|'D'){
 const id=randomUUID(),dir=join(ROOT,'artifacts',id);mkdirSync(dir);
 const row={mode:'DEVELOPMENT_OFFLINE' as const,index:0,rowId:id,rootId:'pair',arm,user:id+'@synthetic.invalid',session:id,rootHash:hash(task),referenceHash:hash('NO_REFERENCE'),operatorBlock:'UNASSIGNED_DEVELOPMENT_ONLY' as const,timeBlock:'DEVELOPMENT_ONLY' as const};
 return new IsolatedNativeMappedStagePort(join(dir,'state'),row,[],task,'NONE',new FixtureClock());
}
const capability={domain:'INJECTED_FAKE_HTTP' as const,capabilityClass:'EXTERNALLY_PROVISIONED_NOT_FROM_JSON' as const,execute:async():Promise<never>=>{throw Error('unused during constructor check')}};
const pair=buildExternallyInjectedPairCandidate({capability,publicTask:task,shared,provisionalModel:'gpt-fixture',stagePorts:{C_STAR:port('C*'),D:port('D')}});
for(const adapter of [pair.C_STAR,pair.D])assert.ok(adapter instanceof ResponsesSessionCandidate,'External pair selected a session outside V5.3');
console.log('Both external pair sessions resolve to the pinned V5.3 class');
