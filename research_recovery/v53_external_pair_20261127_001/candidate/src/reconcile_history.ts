// Read-only projections of all three historical receipt ledgers. Never a replay.
import {readFileSync,readdirSync} from 'node:fs';import {join} from 'node:path';import {createHash} from 'node:crypto';
const sha=(p:string)=>createHash('sha256').update(readFileSync(p)).digest('hex');
const versions=[['V1','paid_dev_pilot_20261021062048','RESPONSE_UNEXPECTED_FIELD:access_programs'],
 ['V3','paid_dev_v3_20261021075543_209c9a38','RESPONSE_UNDOCUMENTED_FIELD:billing'],
 ['V5','paid_canary_v5_20261022182436_34765ea3','RESPONSE_UNDOCUMENTED_FIELD:tool_usage']] as const;
export function reconcileHistory(installedRoot:string){
 const rows=versions.map(([version,run,rejectCode])=>{
  const dir=join(installedRoot,'artifacts',run),ledger=join(dir,'paid-http-events.jsonl'),summary=join(dir,'SUMMARY.json');
  const events=readFileSync(ledger,'utf8').trim().split('\n').map(s=>JSON.parse(s));
  const ack=events.filter(e=>e.event==='DISPATCH_ACKNOWLEDGED'),reserved=events.filter(e=>e.event==='DISPATCH_RESERVED');
  if(ack.length!==1||reserved.length!==1||ack[0].id!==reserved[0].id)throw Error('HISTORICAL_ACK_JOIN_NOT_EXACT');
  const a=ack[0],r=reserved[0];if(a.httpStatus!==200||a.returnedModel!=='gpt-5.6-sol'||a.status!=='completed'||!Number.isSafeInteger(a.usage?.inputTokens)||!Number.isSafeInteger(a.usage?.outputTokens))throw Error('HISTORICAL_ACK_CONFLICT');
  const observations=readdirSync(dir).filter(n=>/OBS.*\.json$/.test(n));if(observations.length!==1)throw Error('HISTORICAL_OBSERVATION_JOIN');
  const observation=join(dir,observations[0]),text=readFileSync(observation,'utf8');
  if(version==='V1'&&!text.includes(rejectCode))throw Error('V1_SCHEMA_INCIDENT_EVIDENCE_MISSING');
  if(version!=='V1'&&!events.some(e=>e.event==='PROVIDER_ACK_SCHEMA_REJECTED_NO_RETRY'&&e.code===rejectCode))throw Error('HISTORICAL_SCHEMA_INCIDENT_EVIDENCE_MISSING');
  return {version,run,ledgerSha256:sha(ledger),summarySha256:sha(summary),observationSha256:sha(observation),
   acknowledgementSequence:a.seq,acknowledgementAt:a.at,httpStatus:a.httpStatus,requestId:a.requestId,responseId:a.responseId,
   model:a.returnedModel,status:a.status,inputTokens:a.usage.inputTokens,outputTokens:a.usage.outputTokens,
   preservedLegacyRawResponseHash:a.responseHash,legacyHashMethod:'PREEXISTING_UNRESTRICTED_JSON_HASH_NOT_RECOMPUTED',
   localSchemaIncident:rejectCode,historicalNativeMisclassifiedAsDispatchUnknown:version==='V3'&&text.includes('PROVIDER_DISPATCH_UNKNOWN'),
   originalSoftwareReservationMicrousd:Math.round(r.conservativeReserveUsd*1e6),providerInvoiceUsd:null,
   originalObservationDisposition:'PRESERVED_FAILED_DEVELOPMENT_OBSERVATION_NO_SEMANTIC_REPLACEMENT'};
 });
 if(new Set(rows.map(r=>r.requestId)).size!==3||new Set(rows.map(r=>r.responseId)).size!==3)throw Error('HISTORICAL_REQUEST_DUPLICATION');
 const s3=JSON.parse(readFileSync(join(installedRoot,'artifacts',versions[1][1],'SUMMARY.json'),'utf8'));
 const s5=JSON.parse(readFileSync(join(installedRoot,'artifacts',versions[2][1],'SUMMARY.json'),'utf8'));
 const reserve=rows.reduce((n,r)=>n+r.originalSoftwareReservationMicrousd,0),carry=Math.round(s3.priorPaidIncident.priorCarryForwardReserveUsd*1e6),actualPrior=rows[0].originalSoftwareReservationMicrousd;
 return {mode:'READ_ONLY_DERIVED_HISTORY_RECONCILIATION',historicalAcknowledgedRequests:rows.length,
  inputTokens:rows.reduce((n,r)=>n+r.inputTokens,0),outputTokens:rows.reduce((n,r)=>n+r.outputTokens,0),rows,
  dispatchReservationSumUsd:reserve/1e6,reportedCarryForwardBufferUsd:(carry-actualPrior)/1e6,
  reportedV3CombinedReservationUsd:s3.combinedSoftwareReservationsUsd,reportedV5CombinedReservationUsd:s5.combinedSoftwareReservationsUsd,
  carryForwardExplanation:'V3 carried V1 forward at 0.25000 rather than the logged 0.18880. The 0.06120 buffer explains 0.59832 versus 0.53712. Neither amount is an invoice.',
  actualProviderInvoiceUsd:null,metadataBillingAuthoritative:false,newProviderRequests:0,newPaidExecution:0,
  historicalRowsRetried:0,semanticsRescored:false,liveCompatibilityEstablished:false};
}
