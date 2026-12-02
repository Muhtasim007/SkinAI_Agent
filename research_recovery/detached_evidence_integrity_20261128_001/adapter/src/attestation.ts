import {sign,verify,type KeyObject} from 'node:crypto';
import {canonical,digest,requireValue,hashString,type Permit,type Trust} from './contracts';
import {verifySignedEvidence,type Event,type VerificationContext} from './evidence';
type Authority={permit?:Permit;payload:Uint8Array;trust:Trust};
/** An externally provisioned recorder key anchors locally captured safe evidence.
 * This is neither a provider signature nor proof against a compromised recorder host. */
function statement(events:Event[],context:VerificationContext,challenge:string){
 requireValue(hashString(challenge),'CUSTODIAN_CHALLENGE_REQUIRED');
 return {version:'LOCAL_CAPTURE_ATTESTATION_V1',origin:'TRUSTED_LOCAL_RECORDER',providerAuthenticated:false,
  challenge,chainHead:events.at(-1)!.eventSha256,eventCount:events.length,contextSha256:digest(context),
  captureClaim:'PROJECTION_AND_CAPTURE_METADATA_ONLY_NO_RESPONSE_BYTE_COMMITMENT'};
}
export function attestLocalCapture(events:Event[],context:VerificationContext,authority:Authority,challenge:string,recorderPrivateKey:KeyObject){
 verifySignedEvidence(events,context,authority);
 const body=statement(events,context,challenge);
 return {...body,signature:sign(null,Buffer.from(canonical(body)),recorderPrivateKey).toString('base64')};
}
export function verifyLocalCaptureAttestation(attestation:ReturnType<typeof attestLocalCapture>,events:Event[],context:VerificationContext,authority:Authority,expectedChallenge:string,trustedRecorderPublicKey:KeyObject){
 verifySignedEvidence(events,context,authority);
 const {signature,...body}=attestation;
 requireValue(digest(body)===digest(statement(events,context,expectedChallenge)),'ATTESTATION_BINDING');
 requireValue(verify(null,Buffer.from(canonical(body)),trustedRecorderPublicKey,Buffer.from(signature,'base64')),'ATTESTATION_SIGNATURE');
 return {locallyAttested:true,providerAuthenticated:false,responseBytesCommitted:false};
}
