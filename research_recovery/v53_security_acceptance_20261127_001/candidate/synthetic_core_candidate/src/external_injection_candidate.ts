import {realpathSync} from 'node:fs';
import {ResponseBoundaryV53, type FakeHttp} from '../../src/response_boundary';
import {ResponsesSessionCandidate} from '../../src/controller_session_v5_3';
import {Config, PublicTask, Row, type Task, type Conf} from '../runtime/src/contracts';
import {executeObservation} from '../runtime/src/engine';
import {FullReservationMeter} from '../runtime/src/maintained/accounting';
import {hash} from '../runtime/src/maintained/records';
import {sharedConfig, verifySources} from './bindings';
import type {IsolatedNativeMappedStagePort} from './native_mapping';

type Port = IsolatedNativeMappedStagePort;
type Hooks = Parameters<typeof executeObservation>[0]['testHooks'];
type Arm = 'C_STAR' | 'D';
type PairInput = {
  capability: {domain:'INJECTED_FAKE_HTTP', execute:FakeHttp},
  publicTask:Task, shared:Conf, provisionalModel:string,
  order:readonly [Arm,Arm], stagePorts:Record<Arm,Port>
};

/** Only the injected offline HTTP interface is implemented in this candidate. */
export function buildExternallyInjectedPairCandidate(input:PairInput) {
  verifySources();
  if (!Array.isArray(input.order) || input.order.length!==2 || new Set(input.order).size!==2 || !input.order.every(x=>x==='C_STAR'||x==='D')) throw Error('PAIR_ORDER_REQUIRED');
  const order=[...input.order];
  const {C_STAR:c,D:d}=input.stagePorts;
  const task=PublicTask.parse(input.publicTask);
  const config=Config.parse(input.shared);
  if (hash(config)!==hash(sharedConfig(c.catalog))) throw Error('PAIR_CONFIG_MISMATCH');
  if (input.capability.domain!=='INJECTED_FAKE_HTTP'||typeof input.capability.execute!=='function')
    throw Error('FAKE_HTTP_REQUIRED');
  for (const port of [c,d]) {
    Row.parse(port.row);
    if (hash(port.catalog)!==config.catalogHash||hash(port.task)!==hash(task)||port.row.rootHash!==hash(task))
      throw Error('PAIR_PUBLIC_CONTEXT_MISMATCH');
  }
  if(c.row.arm!=='C*'||d.row.arm!=='D'||c.row.rootId!==d.row.rootId||c.row.user===d.row.user||
    c.row.rowId===d.row.rowId||c.row.session===d.row.session||realpathSync(c.dir)===realpathSync(d.dir)||c.fault!==d.fault)
    throw Error('PAIR_SCOPE_OR_FAULT_MISMATCH');
  const state=(p:Port)=>hash({...p.preCart,user:null,session:null});
  if ([c,d].some(port=>!port.currentState().known || Object.keys(port.fileProof()).join()!=='target-cart.json'))
    throw Error('PAIR_REQUIRES_FRESH_STATE');
  if(state(c)!==state(d))throw Error('PAIR_INITIAL_STATE_MISMATCH');

  function create(port:Port) {
    const boundary=new ResponseBoundaryV53(input.capability.execute,{
      expectedModel:input.provisionalModel,maxBodyBytes:200000,maxCalls:config.maxDispatchesPerArm,
      maxInputTokens:config.limits.max_input_tokens_per_call,maxOutputTokens:config.limits.max_output_tokens_per_call,
      timeoutMs:config.limits.timeout_ms
    });
    const session=new ResponsesSessionCandidate(port.row.arm,task,config,input.provisionalModel,boundary,port);
    const meter=new FullReservationMeter(config.limits.max_requests,config.limits,config.financial);
    return {port,session,boundary,meter};
  }
  const arms={C_STAR:create(c),D:create(d)};
  const started=new Set<Arm>();
  type Disposition = 'UNATTEMPTED'|'IN_FLIGHT'|'FAILED'|'UNKNOWN_STATE'|'COMPLETED';
  const dispositions:Record<Arm,Disposition>={C_STAR:'UNATTEMPTED',D:'UNATTEMPTED'};
  let stopped=false;
  let running=false;
  async function runArm(arm:Arm,testHooks?:Hooks) {
    if(stopped||running||started.has(arm))throw Error('PAIR_STOPPED_OR_ALREADY_STARTED');
    if (arm!==order[started.size]) throw Error('PAIR_ORDER_VIOLATION');
    running=true;
    started.add(arm);
    dispositions[arm]='IN_FLIGHT';
    const {port,session,boundary,meter}=arms[arm];
    try {
      const observation=await executeObservation({row:port.row,task,catalog:port.catalog,
        fault:port.fault,config,meter,backend:port,adapter:session,dir:port.dir,emit:()=>{},testHooks});
      boundary.recordControllerRelease(observation);
      dispositions[arm]=observation.status;
      stopped=Boolean(observation.stop)||!observation.providerOutcomeKnown||!observation.stateKnown;
      return observation;
    } catch(error) {
      dispositions[arm]='UNKNOWN_STATE';
      stopped=true;
      throw error;
    } finally {running=false;}
  }
  return {runArm,
    sessionStatus:(arm:Arm)=>arms[arm].session.status(),
    sessionKind:(arm:Arm)=>arms[arm].session.constructor.name,
    schedule:()=>({...dispositions}),
    evidence:(arm:Arm)=>arms[arm].boundary.diagnostics(),
    reservation:(arm:Arm)=>arms[arm].meter.checkpoint(),
    unattempted:()=> (['C_STAR','D'] as const).filter(arm=>!started.has(arm))};
}
