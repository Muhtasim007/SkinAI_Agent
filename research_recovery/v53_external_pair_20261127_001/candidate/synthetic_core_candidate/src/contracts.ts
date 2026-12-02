// DEVELOPMENT_OFFLINE. No references, ratings, authority records or final bank.
import {z} from '../runtime/vendor/zod/v4';
import {PublicTask,Catalog,Script,Fault} from '../runtime/src/contracts';
export const id=z.string().regex(/^[A-Za-z0-9_-]{16,100}$/),sha=z.string().regex(/^[a-f0-9]{64}$/);
export const CORE='9ed03a1c2c6bf8e72cc99aa408bf791f878884a13b60e8587453345a15977158';
export const Assignment=z.strictObject({rootToken:id,rootFamilyToken:id,publicTask:PublicTask,
  order:z.enum(['C_STAR_THEN_D','D_THEN_C_STAR']),fault:Fault,
  operatorBlock:z.literal('UNASSIGNED_DEVELOPMENT_ONLY'),timeBlock:z.literal('DEVELOPMENT_ONLY')});
export const WireControl=z.strictObject({kind:z.enum(['CALL','TEXT','BEFORE_DISPATCH_FAILURE','AFTER_DISPATCH_TIMEOUT','INCOMPLETE','ERROR_STATUS','UNKNOWN_STATUS']),name:z.string().regex(/^[A-Za-z0-9_]{1,80}$/).optional(),arguments:z.json().optional(),text:z.string().max(20000).optional(),callId:z.string().max(64).optional(),modelOverride:z.enum(['gpt-5.6-sol','gpt-6-sol']).optional(),usageMode:z.enum(['COMPLETE','MISSING','PARTIAL']).optional(),opaqueReasoning:z.boolean().optional(),duplicateCalls:z.boolean().optional()});
export const Stimuli=z.strictObject({kind:z.literal('IMMUTABLE_OFFLINE_WIRE_CONTROLS_NOT_MODEL_OUTPUT'),steps:z.array(WireControl).min(1).max(4)});
export const Manifest=z.strictObject({mode:z.literal('DEVELOPMENT_OFFLINE'),
  provenance:z.literal('GENERIC_ENGINEERING_CONTROLS_NOT_INDEPENDENT_CASES'),scopeCandidate:z.literal('SYNTHETIC_CORE_STAGE_ONLY'),sourceAcceptance:z.literal('OPEN_NOT_APPROVED'),PILOT_READY:z.literal(false),catalogProvenance:z.literal('DEVELOPMENT_CONTROL_ONLY_NOT_STUDY_FACTS'),launch:z.literal(false),
  protocolApproved:z.literal(false),benchmarkAuthorized:z.literal(false),
  originalCoreSha256:z.literal(CORE),runnerSourceSha256:sha,sharedConfigSha256:sha,
  independentSeed:z.null(),independentCustody:z.null(),catalog:Catalog,
  assignments:z.array(Assignment).min(1).max(12),excludedFamilies:z.array(id),provisionalModel:z.enum(['gpt-5.6-sol','gpt-6-sol']),adapter:z.enum(['DISABLED','OFFLINE_WIRE_CONTROL']).default('DISABLED'),
  developmentControls:Stimuli.optional()});
export type ManifestType=z.infer<typeof Manifest>;
export const WorkerJob=z.strictObject({mode:z.literal('DEVELOPMENT_OFFLINE'),launch:z.literal(false),
  sourceSha256:sha,manifestSha256:sha,index:z.number().int().nonnegative(),rootToken:id,
  arm:z.enum(['C*','D']),observationToken:id,publicTask:PublicTask,catalog:Catalog,fault:Fault,
  provisionalModel:z.enum(['gpt-5.6-sol','gpt-6-sol']),adapter:z.enum(['DISABLED','OFFLINE_WIRE_CONTROL']),developmentControls:Stimuli.optional(),
  stateDirectory:z.string().regex(/^[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+$/)});
export function publicSafety(value:unknown):void{
  const text=JSON.stringify(value);
  if(/(?:https?|mongodb(?:\+srv)?):\/\/|Bearer\s+\S+|\bsk-[A-Za-z0-9_-]{8,}/i.test(text))throw Error('EXTERNAL_OR_SECRET_STRING_REJECTED');
  const walk=(v:any)=>{if(!v||typeof v!=='object')return;for(const [key,item]of Object.entries(v)){
    if(/^(?:apiKey|credentials?|authorization|endpoint|baseUrl|privateReference|expectedAnswers?|expectedToolPaths?|rubric|referencePath|controllerDisable|testHooks)$/i.test(key))throw Error('FORBIDDEN_INPUT_FIELD');walk(item);
  }};walk(value);
}
