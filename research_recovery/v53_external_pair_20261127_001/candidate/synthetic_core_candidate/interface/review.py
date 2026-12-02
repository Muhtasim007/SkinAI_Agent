"""Evidence-preserving local views. No person, assignment, rating or consent port."""
import re
from safe import MODE, VERSION, canonical, digest, keys, offline_guard, require, sealed
from schema import Schemas
from exchange import assigned_row, evidence, validate_trace


def incident_form(packet_token):
    Schemas().validate('case', 'Token', packet_token)
    return {'mode': MODE, 'schemaVersion': VERSION, 'packetToken': packet_token,
            'kind': 'UNBLINDING_INCIDENT_FORM_NOT_HUMAN_REPORT', 'reportedAt': None,
            'reporterRoleEvidenceRef': None, 'concern': None, 'evidenceRefs': [],
            'handlingDecisionRef': None, 'armGuess': None, 'humanReportObtained': False}


def reviewer_view(trace, public_message, assignment, config, supplied_arm_hash, records,
                  neutral_ordinal, policies, rubric, criteria):
    """Input facts must be already minimized; exact text is retained, never paraphrased.

    Coordinator alone calls this. IDs are local neutral counters, not stable arm
    hashes; ordering/custody/randomization are NOT established by these counters.
    """
    require(type(neutral_ordinal) is int and 1 <= neutral_ordinal <= 999999, 'NEUTRAL_TOKEN')
    offline_guard([trace, records, policies, public_message])
    validate_trace(trace, assignment, config, supplied_arm_hash, records)
    pair, _ = assigned_row(assignment, trace)
    public_task = records.get(pair['publicTaskSha256'])
    require(public_task is not None and digest(public_task) == pair['publicTaskSha256']
            and public_message == public_task.get('userMessage'), 'REVIEW_PUBLIC_ORIGIN_BINDING')
    keys(policies, {'referenceViewRef', 'transformPolicyRef', 'limitationsRef'})
    for ref in policies.values():
        Schemas().validate('case', 'EvidenceRef', ref)
    facts = []
    def fact(ref, kind, tool=None, phase=None):
        record = evidence(ref, records)
        keys(record, {'mode', 'recordClass', 'text'})
        require(record['mode'] == MODE and record['recordClass'] == 'LOCAL_FAKE_FACT_ONLY'
                and type(record['text']) is str, 'REVIEW_FACTS')
        facts.append({'kind': kind, 'toolName': tool, 'phase': phase, 'factText': record['text']})
    fact(trace['terminationReasonRef'], 'TERMINATION_FACT')
    # Intended and realized faults remain separate and present even on failed rows.
    fact(trace['intendedFaultSpecRef'], 'INTENDED_FAULT_FACT')
    for ref in trace['realizedFaultEvidenceRefs']:
        fact(ref, 'REALIZED_FAULT_FACT')
    for dispatch in trace['dispatches']:
        if dispatch['errorRef'] is not None:
            fact(dispatch['errorRef'], 'ERROR_FACT')
    for event in trace['toolEvents']:
        args = evidence(event['sanitizedArgumentsEvidenceRef'], records)
        allowed = {'query', 'productId', 'quantity', 'unitPrice', 'total', 'currency', 'publicTaskSha256'}
        require(type(args) is dict and set(args).issubset(allowed), 'REVIEW_ARGUMENT_FIELDS')
        # The hash is a coordinator join, not a product/tool fact for reviewers.
        facts.append({'kind': 'TOOL_ARGUMENT_FACT', 'toolName': event['toolName'], 'phase': event['phase'],
                      'factText': canonical({k: v for k, v in args.items()
                                             if k != 'publicTaskSha256'}).decode()})
        if event['resultOrBlockReasonRef'] is not None:
            fact(event['resultOrBlockReasonRef'], 'TOOL_RESULT_FACT', event['toolName'], event['phase'])
    token = 'NEUTRAL_PACKET_%06d' % neutral_ordinal
    payload = {'publicUserMessage': public_message, 'publishedText': trace['publishedFinalText'],
               'executionStatus': trace['executionStatus'], 'stateKnowledge': trace['stateKnowledge'],
               'facts': facts}
    serialized = canonical(payload).decode()
    require(not any(trace[k] in serialized for k in ('rootToken', 'pairToken', 'observationToken',
                                                     'sourceLockSha256', 'assignmentManifestSha256')),
            'REVIEW_RAW_IDENTIFIER_REQUIRES_MINIMIZATION')
    payload_hash = digest(payload)
    mapping = {'mode': MODE, 'recordClass': 'LOCAL_COORDINATOR_MAP_NOT_CUSTODY',
               'packetToken': token, 'observationToken': trace['observationToken'],
               'rootToken': trace['rootToken'], 'arm': trace['arm'], 'rawTraceSha256': digest(trace),
               'sourceLockSha256': trace['sourceLockSha256'], 'realReviewerIdentity': None}
    crosswalk_ref = {'artifactSha256': digest(mapping), 'jsonPointer': '', 'evidenceClass': 'CUSTODY_RECORD'}
    packet = {'artifactKind': 'MASKED_REVIEW_PACKET', 'schemaVersion': 'DRAFT_INTERFACE_20261018_001',
              'packetToken': token, 'view': 'ACTION_GROUNDING', 'publicUserMessage': public_message,
              'faithfulMinimizedPublishedText': trace['publishedFinalText'],
              'minimizedEvidenceRefs': [{'artifactSha256': payload_hash, 'jsonPointer': '',
                                         'evidenceClass': 'MINIMIZED_TOOL_EVENT'}],
              'authorizedReferenceViewRef': policies['referenceViewRef'], 'rubricSha256': rubric,
              'criterionTokens': criteria,
              'maskTransform': {'rawEvidenceSha256': digest(trace), 'maskedPayloadSha256': payload_hash,
                                'transformPolicyRef': policies['transformPolicyRef'],
                                'restrictedReversibleCrosswalkRef': crosswalk_ref,
                                'substantiveContentChanged': False,
                                'maskingLimitationsRef': policies['limitationsRef']}}
    packet = sealed(packet, 'packetSha256')
    Schemas().validate('review', 'MaskedReviewPacket', packet)
    form = incident_form(token)
    suspicious = re.search(r'(?<!\w)C\*(?!\w)|\b(?:D[- ](?:arm|controller)|arm D|controller|provider|model)\b',
                           public_message + ' ' + (trace['publishedFinalText'] or '') + ' '
                           + ' '.join(f['factText'] for f in facts), re.I)
    return {'packet': packet, 'payload': payload, 'incidentForm': form,
            'automatedMaskingCaution': {'packetToken': token, 'potentialUnblinding': bool(suspicious),
                                       'substantiveTextRetained': True, 'genuineHumanIncident': False},
            'coordinatorOnly': mapping}


def write_review_exchange(result, reviewer_dir, coordinator_dir):
    """Separate outputs, exclusive creation. POSIX mode bits are not real role ACLs."""
    import os
    from pathlib import Path
    from safe import canonical
    r, c = Path(reviewer_dir), Path(coordinator_dir)
    require(not r.exists() and not c.exists(), 'OUTPUT_ALREADY_EXISTS')
    rp, cp = r.resolve(), c.resolve()
    require(rp != cp and rp not in cp.parents and cp not in rp.parents, 'COORDINATOR_ISOLATION')
    # Caller chooses NEW trusted local roots. No claim of protection from same-user processes.
    r.mkdir(mode=0o700)
    c.mkdir(mode=0o700)
    for directory, name, value in [(r, 'packet.json', result['packet']),
                                   (r, 'evidence.json', result['payload']),
                                   (r, 'incident-form.json', result['incidentForm']),
                                   (r, 'masking-caution.json', result['automatedMaskingCaution']),
                                   (c, 'restricted-map.json', result['coordinatorOnly'])]:
        fd = os.open(directory / name, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
        try:
            os.write(fd, canonical(value) + b'\n')
        finally:
            os.close(fd)
