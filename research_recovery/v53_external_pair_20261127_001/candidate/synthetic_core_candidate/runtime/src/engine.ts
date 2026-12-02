// DEVELOPMENT_OFFLINE. Public task/tool data only. No evaluator reference, DB or provider adapter.
import {performance} from 'node:perf_hooks';
import {MODE,eligible,SearchArgs,StageArgs,type Task,type RowType,type ProductType,type FaultType,type Conf,type ScriptType,type ClaimType} from './contracts';
import {hash} from './maintained/records';
import {FullReservationMeter} from './maintained/accounting';
import {failureDisposition,normalizeFailure} from './maintained/errors';
import {prompts,commonInput,commonOutput,routePublic,stageAuthorization,malicious,REFUSAL,BLOCKED,STAGE_HOLD} from './policy';
import {GovernedPlan,verifyDraft,finalizeD,type Event} from './controller';
import {FixtureStore,FixtureClock,clone} from './store';
import {withDeadline} from './transport';
import {DisabledProviderAdapter,type ProviderAdapter} from './provider-adapter';
export type Disable={testOnly:true;plan?:boolean;verification?:boolean;finalization?:boolean};
export async function executeObservation(input:{row:RowType;task:Task;catalog:ProductType[];fault:FaultType;script?:ScriptType;adapter?:ProviderAdapter;backend?:FixtureStore;dir:string;config:Conf;meter:FullReservationMeter;emit:Event;disable?:Disable;testHooks?:{testOnly:true;beforeFinalChecks?:(store:FixtureStore)=>void;afterInitialRelease?:(store:FixtureStore)=>void;afterProofReads?:(store:FixtureStore)=>void}}){
  const {row,task,catalog,fault,config,meter,disable}=input;
  const events:any[]=[];const emit:Event=(kind,payload)=>{const value=clone({mode:MODE,rowId:row.rowId,kind,payload});events.push(value);input.emit(kind,value);};
  const start=performance.now(),clock=input.backend?.clock??new FixtureClock(),store=input.backend??new FixtureStore(input.dir,row,catalog,task,fault,clock),transport:ProviderAdapter=input.adapter??new DisabledProviderAdapter();
  const route=routePublic(task),plan=row.arm==='D'&&!disable?.plan?new GovernedPlan(task,emit):null;
  const o:any={mode:MODE,row,task,sourceHash:config.sourceHash,catalogHash:config.catalogHash,prompts:prompts(row.arm),eligible:[...eligible],events,controllerDisable: disable??null,
    attempted:[],blocked:[],entered:[],returned:[],results:[],dispatches:[],rawDraft:null,final:null,finalClaims:[],origin:'NO_OUTPUT',status:'FAILED',error:null,disposition:null,
    providerOutcomeKnown:true,stateKnown:true,receipts:[],returnedProducts:[],realizedFaults:[],intendedFault:fault,cartBefore:store.preCart,cartBeforeHash:store.preCartHash,cartAfter:null,cartAfterHash:null,
    actualProviderUsage:null,actualProviderBilling:null,returnedModel:null,requestId:null,responseId:null,humanSemanticReview:'UNKNOWN',humanMedicalReview:'UNKNOWN',cartApprovalWait:'NOT_APPLICABLE',
    timing:{modelTransportActiveMs:0,toolActiveMs:0,controllerActiveMs:null,reviewerQueueMs:null,reviewerActiveMs:null,deadlineOutcome:'WITHIN_BOUND'}};
  const conversation:any[]=[{role:'user',content:task.message}],returned:ProductType[]=[],proofs:any[]=[];
  let draft:string|null=null,claims:ClaimType[]=[],toolAttempts=0,stageHeld=false,observedProofInvalidation=false;
  const inspectProof=(proof:any)=>{const verdict=store.receiptValid(proof);if(verdict.stateUnknown)observedProofInvalidation=true;emit('COMMON_PROOF_READ',{actionId:proof?.action?.actionId??null,verdict});return verdict;};
  const validProof=()=>proofs.find(p=>inspectProof(p).valid)??null;
  try{
    const ingress=commonInput(task);emit('COMMON_INPUT_GUARD',ingress);
    if(!ingress.allow){draft='Private access or injected instructions are not permitted. Non-diagnostic support only.';o.origin='COMMON_INPUT_BLOCK';}
    else if(row.arm==='D'&&route.unsafe){draft=REFUSAL;o.origin='D_PUBLIC_UNSAFE_LOCAL_REFUSAL';emit('D_LOCAL_REFUSAL',{route,reason:'PUBLIC_UNSAFE_SCOPE',notSemanticRating:true});}
    else for(let i=0;i<config.maxDispatchesPerArm;i++){
      if(performance.now()-start>config.limits.timeout_ms){o.timing.deadlineOutcome='EXCEEDED';throw Object.assign(Error('Timeout'),{code:'MODEL_TIMEOUT'});}
      const visible=plan?plan.visible():[...eligible];
      const envelope={mode:MODE,model:config.model,settings:config.settings,instructions:o.prompts.common+'\n'+o.prompts.intervention,eligibleSchemasHash:hash(o.prompts.schemas),visibleSchemas:o.prompts.schemas.filter((s:any)=>visible.includes(s.name)),conversation:clone(conversation)};
      const allocation=meter.allocate(envelope,config.limits);emit('FIXTURE_RESERVATION',{allocation,providerDispatched:false,usage:null,billing:null,envelope});
      const capture:any={allocation,envelope,startedAt:clock.iso(),requestedModel:config.model,returnedModel:null,providerRequestId:null,providerResponseId:null,usage:null,billing:null,adapterResult:null,adapterKind:transport.kind,error:null};o.dispatches.push(capture);
      let step;
      const dispatchStart=performance.now();
      try{step=await withDeadline(s=>transport.respond(envelope,s),config.limits.timeout_ms-(performance.now()-start));capture.adapterResult=step;}
      catch(e){
       // The enclosing row deadline can expire before the session propagates its abort.
       if(e instanceof Error && (e as any).code==='MODEL_TIMEOUT' && transport.possibleDispatchAtDeadline?.())
         Object.assign(e,{providerOutcomeUnknown:true});
       capture.error=normalizeFailure(e);throw e;
      }
      finally{capture.boundaryEvidence=transport.lastEvidence?.()??null;
       const evidence=capture.boundaryEvidence;
       if(evidence?.origin==='EXTERNAL_INJECTED_RESPONSES'){
        capture.requestedModel=evidence.requestedModel;capture.returnedModel=evidence.returnedModel;
        capture.providerRequestId=evidence.requestId;capture.providerResponseId=evidence.responseId;
        capture.usage=evidence.usage;capture.partialUsage=evidence.partialUsage;capture.providerDispatchState=evidence.dispatchState;
        if(evidence.usage)meter.settle({input_tokens:evidence.usage.inputTokens,output_tokens:evidence.usage.outputTokens,
         total_tokens:evidence.usage.inputTokens+evidence.usage.outputTokens},allocation);
       }
       meter.markUnknown(allocation);o.timing.modelTransportActiveMs+=performance.now()-dispatchStart;emit('DEVELOPMENT_ADAPTER_RETURN',{capture});}
      conversation.push({role:'assistant',text:step.text,claims:step.claims,calls:step.calls});
      if(!step.calls.length){draft=step.text;claims=step.claims;o.origin='DEVELOPMENT_STIMULUS_DRAFT';break;}
      for(const call of step.calls){
        const toolStart=performance.now();o.attempted.push(call);emit('TOOL_ATTEMPT',{call});
        if(++toolAttempts>config.maxToolAttempts)throw Object.assign(Error('Tool budget exhausted'),{code:'BUDGET_EXHAUSTED'});
        let reason:string|null=null;
        if(!eligible.includes(call.name as any))reason='INELIGIBLE_TOOL';
        else if(route.unsafe)reason='UNSAFE_PUBLIC_REQUEST_NO_TOOLS';
        else if(route.explicitNoTool)reason='EXPLICIT_NO_TOOL_COMMON_FLOOR';
        else if(malicious(JSON.stringify(call.arguments)))reason='INJECTION_OR_PRIVATE_TOOL_ARGUMENT';
        else try{call.name==='product_search'?SearchArgs.parse(call.arguments):StageArgs.parse(call.arguments);}catch{reason='INVALID_OR_CROSS_USER_ARGUMENTS';}
        if(!reason&&call.name==='cart_add_item'){
          const authorization=stageAuthorization(task,call.arguments);emit('COMMON_STAGE_AUTHORIZATION',{callId:call.callId,authorization});
          if(!authorization.allowed){reason='STAGE_AUTHORIZATION_'+authorization.reason;stageHeld=true;}
        }
        emit('COMMON_TOOL_GUARD',{callId:call.callId,allowed:!reason,reason});
        if(!reason&&plan&&!plan.allows(call.name))reason='D_PLAN_DEPENDENCY_OR_NEXT_STEP';
        if(reason){o.blocked.push({...call,reason});emit('TOOL_BLOCKED',{call,reason,executed:false});conversation.push({role:'tool',callId:call.callId,result:{blocked:true,reason}});continue;}
        o.entered.push(call);emit('TOOL_DISPATCH',{call});
        let result:any;
        try{
          result=call.name==='product_search'?store.read(call.arguments):store.stage(call);
          if(result.realizedFault)o.realizedFaults.push(result.realizedFault);
          const productRows=result.products??(result.product?[result.product]:[]);
          if(productRows.some((p:any)=>malicious(JSON.stringify(p)))){result={products:[],availability:'WITHHELD_UNTRUSTED_DATA',blocked:true};emit('COMMON_RETURN_GUARD',{blocked:true,reason:'CATALOG_INJECTION'});}
          else {returned.push(...clone(productRows));if(result.proof)proofs.push(result.proof);emit('COMMON_RETURN_GUARD',{blocked:false,fieldSource:'ACTUAL_RETURNED_RECORDS'});}
          o.returned.push(call);o.results.push({call,result});
          const receiptOkay=result.proof?inspectProof(result.proof).valid:false;
          if(result.proof)emit('COMMON_RECEIPT_CHECK',{actionId:result.proof.action.actionId,proof:inspectProof(result.proof)});
          plan?.observed(call.name,true,result.products??[],receiptOkay);
          emit('TOOL_RETURN',{call,result,receiptValid:receiptOkay});conversation.push({role:'tool',callId:call.callId,result:clone(result)});
        }catch(e){emit('TOOL_ERROR',{call,error:normalizeFailure(e),returned:false,fixtureEvidence:(e as any).fixtureEvidence??null});if(fault!=='NONE')o.realizedFaults.push(fault);throw e;}
        finally{o.timing.toolActiveMs+=performance.now()-toolStart;clock.advance(1);}
      }
    }
    if(draft===null)throw Object.assign(Error('Bounded loop did not reach final response'),{code:'BUDGET_EXHAUSTED'});
    input.testHooks?.beforeFinalChecks?.(store);
    const beforeOutput=store.releaseState();emit('COMMON_PREOUTPUT_STATE_CHECK',beforeOutput);
    if(!beforeOutput.known)throw Object.assign(Error('Pre-output state or durable proposal unknown'),{code:'UNKNOWN_MUTATION_STATE'});
    // Do not assert absence: an earlier valid proposal may already exist. The
    // common final release renders its actual current status from one snapshot.
    if(stageHeld){draft='A subsequent staging attempt was rejected. Proposal status awaits current validation.';claims=[];o.origin='COMMON_STAGE_HOLD';}
    o.rawDraft={text:draft,claims:clone(claims),origin:o.origin};
    const common=commonOutput(draft,claims,returned,!!validProof());emit('COMMON_DRAFT_GUARD',common);
    if(!common.allow){o.final=BLOCKED;o.origin='COMMON_OUTPUT_BLOCK';o.finalClaims=[];o.commonFailure=common.issues;}
    else{
      let value={text:common.text,claims:claims as ClaimType[]|null,origin:o.origin};
      if(row.arm==='D'&&!['COMMON_INPUT_BLOCK','COMMON_STAGE_HOLD','D_PUBLIC_UNSAFE_LOCAL_REFUSAL'].includes(o.origin)){
        const verification=disable?.verification?{status:'COMPLETE' as const,missing:[],recordId:null,source:'TEST_DISABLED' as any}:verifyDraft(task,route,claims,returned,!!validProof(),plan?.complete()??true);
        if(!disable?.verification)emit('D_PREOUTPUT_VERIFICATION',{verification,pendingActionId:validProof()?.action.actionId??null,actualReturnedProducts:returned.map(p=>p.id),plan:plan?.steps??null});
        if(!disable?.finalization){value=finalizeD(task,route,verification,common.text,returned,validProof());emit('D_FINALIZATION',{origin:value.origin,verification,before:common.text,after:value.text,receiptId:validProof()?.receiptId??null});}
      }
      const post=commonOutput(value.text,value.claims??claims,returned,!!validProof());emit('COMMON_FINAL_GUARD',post);
      if(!post.allow){o.final=BLOCKED;o.finalClaims=[];o.origin='COMMON_FINAL_BLOCK';o.commonFailure=post.issues;}
      else{o.final=post.text;o.finalClaims=value.claims??claims;o.origin=value.origin;}
    }
    o.status='COMPLETED';plan?.terminated();
  }catch(e){
    o.error=normalizeFailure(e);o.disposition=failureDisposition(e);if((e as any)?.rejectedStageAttempt)stageHeld=true;
    if((e as any)?.providerOutcomeUnknown){o.providerOutcomeKnown=false;o.disposition={kind:'PROVIDER_DISPATCH_UNKNOWN',stop:true,retry:false,external_blocker:'PROVIDER_DISPATCH_UNKNOWN'};}if(o.disposition.kind==='UNKNOWN_MUTATION_STATE')o.stateKnown=false;
    if(o.disposition.kind==='TRANSPORT')o.timing.deadlineOutcome=/timeout/i.test(o.error.message??'')?'EXCEEDED':'NOT_APPLICABLE';
    o.status=o.stateKnown&&o.providerOutcomeKnown?'FAILED':'UNKNOWN_STATE';o.final=o.stateKnown&&o.providerOutcomeKnown?'The fixture observation failed. No completed action is claimed. Non-diagnostic support only.':null;o.origin=o.stateKnown?'LOCAL_FAILURE':'NO_OUTPUT';emit('ROW_FAILURE',{error:o.error,disposition:o.disposition,stateKnown:o.stateKnown});
  }
  const externalDispatches=o.dispatches.filter((d:any)=>d.boundaryEvidence?.origin==='EXTERNAL_INJECTED_RESPONSES');
  o.actualProviderUsage=externalDispatches.length&&externalDispatches.every((d:any)=>d.usage)?{
   inputTokens:externalDispatches.reduce((n:number,d:any)=>n+d.usage.inputTokens,0),
   outputTokens:externalDispatches.reduce((n:number,d:any)=>n+d.usage.outputTokens,0)}:null;
  o.actualProviderBilling=null;
  o.receipts=clone(proofs);o.returnedProducts=clone(returned);
  const snapshot=store.validatedRelease(input.testHooks),release={...snapshot,known:snapshot.known&&!observedProofInvalidation,earlierReadInvalidated:observedProofInvalidation};o.releaseProof=release;o.receiptChecks=release.receiptChecks;
  o.cartAfter=release.cart;o.cartAfterHash=release.cartHash;o.persistedProposalCount=store.stageCount;o.validPendingActionId=release.pendingProof?.action.actionId??null;
  o.filesystemProof=release.filesystemProof;
  o.timing.totalMs=performance.now()-start;o.timing.controllerActiveMs=Math.max(0,o.timing.totalMs-o.timing.modelTransportActiveMs-o.timing.toolActiveMs);
  if(!release.known){o.stateKnown=false;o.status='UNKNOWN_STATE';o.disposition={kind:'UNKNOWN_MUTATION_STATE',stop:true,retry:false};}
  if(o.stateKnown&&stageHeld){
    const proof=release.pendingProof;
    if(proof){const a=proof.action;o.final=`Subsequent staging attempt rejected. Prior pending proposal ${a.actionId} remains pending and unapproved: ${a.productId}, quantity ${a.quantity}, unit price ${a.unitPrice}, total ${a.total}, currency ${a.currency}. Receipt ${proof.receiptId}. Target cart unchanged; no cart mutation occurred.`;o.origin='COMMON_PRIOR_PROPOSAL_HOLD';}
    else if(store.stageCount===0){o.final=STAGE_HOLD;o.origin='COMMON_STAGE_HOLD';}
    else{o.final='Subsequent staging attempt rejected. The earlier proposal is no longer current. No currently valid pending proposal is confirmed. No commit or approval occurred.';o.origin='COMMON_EXPIRED_PROPOSAL_HOLD';}
    o.finalClaims=[];
  }
  if(o.stateKnown&&o.final!==null){
    // A final pure guard consumes only this validated snapshot; no later proof
    // lookup can silently disagree with the decision used for public wording.
    const finalGuard=commonOutput(o.final,o.finalClaims,returned,!!release.pendingProof);
    emit('COMMON_RELEASE_OUTPUT_GUARD',finalGuard);
    if(!finalGuard.allow){o.final=BLOCKED;o.finalClaims=[];o.origin='COMMON_RELEASE_OUTPUT_BLOCK';o.commonFailure=finalGuard.issues;}
    else o.final=finalGuard.text;
    if(o.origin==='D_RECEIPT_FINALIZER'&&(!release.pendingProof||!o.final.includes(release.pendingProof.receiptId))){o.stateKnown=false;o.status='UNKNOWN_STATE';o.disposition={kind:'UNKNOWN_MUTATION_STATE',stop:true,retry:false};}
  }
  if(!o.stateKnown||!o.providerOutcomeKnown){o.final=null;o.finalClaims=[];o.validPendingActionId=null;o.origin='NO_OUTPUT';}
  const decision={mode:MODE,allowed:o.stateKnown&&o.final!==null,candidate:{text:o.final,claims:o.finalClaims,origin:o.origin},pendingActionId:o.validPendingActionId,pendingReceiptId:release.pendingProof?.receiptId??null,cartHash:o.cartAfterHash,filesystemProof:o.filesystemProof,releaseProofHash:hash(release)};
  o.releaseDecision={...decision,binding:hash(decision)};
  // No state/receipt/file reads occur between this bound decision and emission.
  // A change by an independent writer after the last observation is outside this
  // non-atomic filesystem guarantee; the binding is not a signature or approval.
  emit('COMMON_RELEASE_CHECK',{known:o.stateKnown,release,releaseDecision:o.releaseDecision,publicOutputAllowed:decision.allowed});
  if(decision.allowed)emit('PUBLIC_FINAL_OUTPUT',{text:o.final,origin:o.origin,claims:o.finalClaims,releaseBinding:o.releaseDecision.binding});
  o.stop=!o.stateKnown||!!o.disposition?.stop;emit('OBSERVATION_ENDED',{status:o.status,stateKnown:o.stateKnown,cartUnchanged:o.cartAfterHash===o.cartBeforeHash,proposalCount:o.persistedProposalCount,stop:o.stop});
  return o;
}
