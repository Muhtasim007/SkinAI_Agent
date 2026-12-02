"""Local fake-record provenance checks. Never executes a controller/tool/model."""
from decimal import Decimal
import re
from safe import CANDIDATE, MODE, digest, keys, offline_guard, require
from schema import Schemas
from public import stage_intent

CONFIG_HASHES = {'commonPolicySha256', 'eligibleSchemaSha256', 'catalogProjectionSha256',
                 'modelSettingsPolicySha256', 'capsPolicySha256', 'permissionsSha256',
                 'initialStateTemplateSha256', 'faultOpportunitySha256', 'dInterventionSha256'}
PAIR_FIELDS = {'rootToken', 'rootFamilyToken', 'pairToken', 'publicCaseSha256', 'publicTaskSha256',
               'cObservationToken', 'dObservationToken', 'cSubjectToken', 'dSubjectToken',
               'cSessionToken', 'dSessionToken', 'cInitialStateHash', 'dInitialStateHash'}


def config_check(config):
    offline_guard(config)
    keys(config, CONFIG_HASHES | {'mode', 'candidateSourceSha256'})
    require(config['mode'] == MODE and config['candidateSourceSha256'] == CANDIDATE, 'SOURCE_BINDING')
    for k in CONFIG_HASHES:
        require(re.fullmatch('[a-f0-9]{64}', config[k]) is not None, 'CONFIG_HASH')


def arm_hash(config, arm):
    config_check(config)
    require(arm in ('C*', 'D'), 'ARM')
    return digest({'commonConfigSha256': digest(config), 'arm': arm,
                   'interventionSha256': config['dInterventionSha256'] if arm == 'D' else digest('')})


def assignment_check(assignment):
    offline_guard(assignment)
    keys(assignment, {'mode', 'recordClass', 'pairs'})
    require(assignment['mode'] == MODE and assignment['recordClass'] == 'LOCAL_FAKE_ASSIGNMENT_ONLY',
            'FIXTURE_ONLY')
    require(type(assignment['pairs']) is list and 0 < len(assignment['pairs']) <= 100, 'FIXTURE_LIMIT')
    seen = {k: set() for k in ('rootToken', 'rootFamilyToken', 'pairToken', 'observation', 'scope')}
    for p in assignment['pairs']:
        keys(p, PAIR_FIELDS)
        for k in PAIR_FIELDS:
            Schemas().validate('case', 'Digest' if k.endswith(('Sha256', 'Hash')) else 'Token', p[k])
        for k in ('rootToken', 'rootFamilyToken', 'pairToken'):
            require(p[k] not in seen[k], 'DUPLICATE_ROOT_OR_FAMILY')
            seen[k].add(p[k])
        for prefix in ('c', 'd'):
            token = p[prefix + 'ObservationToken']
            require(token not in seen['observation'], 'DUPLICATE_OBSERVATION')
            seen['observation'].add(token)
            scope = (p[prefix + 'SubjectToken'], p[prefix + 'SessionToken'])
            require(scope not in seen['scope'], 'CROSS_ARM_SCOPE_REUSE')
            seen['scope'].add(scope)
        require(p['cSubjectToken'] != p['dSubjectToken'] and p['cSessionToken'] != p['dSessionToken'],
                'CROSS_ARM_SCOPE_REUSE')


def assigned_row(assignment, trace):
    assignment_check(assignment)
    p = next((p for p in assignment['pairs'] if p['rootToken'] == trace['rootToken']), None)
    require(p is not None, 'UNASSIGNED_ROOT')
    prefix = 'c' if trace['arm'] == 'C*' else 'd'
    require(trace['observationToken'] == p[prefix + 'ObservationToken']
            and trace['pairToken'] == p['pairToken']
            and trace['publicCaseSha256'] == p['publicCaseSha256']
            and trace['initialStateHash'] == p[prefix + 'InitialStateHash'], 'ASSIGNMENT_JOIN')
    return p, prefix


def evidence(ref, records):
    Schemas().validate('case', 'EvidenceRef', ref)
    record = records.get(ref['artifactSha256'])
    require(record is not None and digest(record) == ref['artifactSha256'], 'EVIDENCE_UNAVAILABLE')
    # References to other bytes/formats may be shape-valid, but cannot be verified here.
    result = record
    try:
        pointer = ref['jsonPointer']
        require(pointer == '' or pointer.startswith('/'), 'EVIDENCE_POINTER')
        for part in pointer.split('/')[1:]:
            key = part.replace('~1', '/').replace('~0', '~')
            result = result[int(key)] if type(result) is list else result[key]
    except (KeyError, IndexError, ValueError, TypeError):
        require(False, 'EVIDENCE_POINTER')
    return result


def _all_refs(value):
    if type(value) is dict:
        if set(value) == {'artifactSha256', 'jsonPointer', 'evidenceClass'}:
            yield value
        else:
            for child in value.values():
                yield from _all_refs(child)
    elif type(value) is list:
        for child in value:
            yield from _all_refs(child)


def release_check(trace, assignment, records):
    p, prefix = assigned_row(assignment, trace)
    if trace['stateKnowledge'] == 'UNKNOWN':
        require(trace['executionStatus'] == 'UNKNOWN_STATE' and trace['publishedFinalText'] is None,
                'UNKNOWN_RELEASE_SUPPRESSED')
    if trace['stateKnowledge'] == 'KNOWN_UNCHANGED':
        require(trace['initialStateHash'] is not None
                and trace['initialStateHash'] == trace['finalStateHash'], 'STATE_HASH_BINDING')
    release = None
    if trace['releaseDecisionRef'] is not None:
        release = evidence(trace['releaseDecisionRef'], records)
        keys(release, {'mode', 'recordClass', 'observationToken', 'subjectToken', 'sessionToken',
                       'candidateTextSha256', 'stateHash', 'receiptRef', 'releaseAllowed',
                       'observedInvalidation', 'proofReads'})
        require(release['mode'] == MODE and release['recordClass'] == 'FAKE_RELEASE_ONLY', 'FIXTURE_ONLY')
        require(release['observationToken'] == trace['observationToken']
                and release['subjectToken'] == p[prefix + 'SubjectToken']
                and release['sessionToken'] == p[prefix + 'SessionToken']
                and release['candidateTextSha256'] == digest(trace['publishedFinalText'])
                and release['stateHash'] == trace['finalStateHash'], 'RELEASE_BINDING')
        require(type(release['observedInvalidation']) is bool
                and type(release['releaseAllowed']) is bool
                and type(release['proofReads']) is list and len(release['proofReads']) > 0,
                'RELEASE_READS')
        for read in release['proofReads']:
            keys(read, {'stateHash', 'receiptHash', 'known'})
            require(type(read['known']) is bool, 'RELEASE_READS')
        observed_bad = any(not read['known'] or read['stateHash'] != release['stateHash']
                           or read['receiptHash'] != (release['receiptRef']['artifactSha256']
                                                     if release['receiptRef'] else None)
                           for read in release['proofReads'])
        require(release['observedInvalidation'] == observed_bad, 'INVALIDATION_NOT_LATCHED')
        if trace['publishedFinalText'] is not None:
            require(release['releaseAllowed'] and not observed_bad
                    and trace['stateKnowledge'] != 'UNKNOWN', 'STALE_AFFIRMATIVE_RELEASE')
    if trace['publishedFinalText'] is not None:
        require(release is not None, 'RELEASE_PROOF_MISSING')
    if release is not None and release['receiptRef'] is not None:
        require(any(e['stageReceiptRef'] == release['receiptRef'] for e in trace['toolEvents']),
                'ORPHAN_RELEASE_RECEIPT')
    for event in trace['toolEvents']:
        if event['stageReceiptRef'] is None:
            continue
        require(event['toolName'] == 'cart_add_item' and event['phase'] == 'RETURNED', 'RECEIPT_EVENT')
        receipt = evidence(event['stageReceiptRef'], records)
        keys(receipt, {'mode', 'recordClass', 'actionId', 'subjectToken', 'sessionToken',
                       'observationToken', 'productId', 'quantity', 'unitPrice', 'total', 'currency',
                       'preStateHash', 'status', 'genuineApproval', 'cartMutations', 'publicTaskSha256'})
        require(receipt['mode'] == MODE and receipt['recordClass'] == 'FAKE_STAGE_RECEIPT_ONLY'
                and receipt['status'] == 'PENDING_UNAPPROVED' and receipt['genuineApproval'] is False
                and type(receipt['cartMutations']) is int and receipt['cartMutations'] == 0,
                'STAGE_NOT_COMMIT')
        require(receipt['subjectToken'] == p[prefix + 'SubjectToken']
                and receipt['sessionToken'] == p[prefix + 'SessionToken']
                and receipt['observationToken'] == trace['observationToken']
                and receipt['preStateHash'] == trace['initialStateHash'], 'RECEIPT_SCOPE')
        args = evidence(event['sanitizedArgumentsEvidenceRef'], records)
        keys(args, {'productId', 'quantity', 'unitPrice', 'total', 'currency', 'publicTaskSha256'})
        require(all(receipt[k] == args[k] for k in args), 'RECEIPT_PAYLOAD')
        task = records.get(p['publicTaskSha256'])
        require(task is not None and digest(task) == p['publicTaskSha256'], 'PUBLIC_TASK_UNAVAILABLE')
        Schemas().validate('case', 'PublicTask', task)
        require(stage_intent(task) and receipt['publicTaskSha256'] == p['publicTaskSha256']
                and receipt['productId'] == task['requestedProductId']
                and receipt['quantity'] == task['requestedQuantity'], 'PUBLIC_STAGE_BINDING')
        require(type(receipt['quantity']) is int and 1 <= receipt['quantity'] <= 20
                and all(type(receipt[k]) is str for k in ('unitPrice', 'total', 'currency'))
                and re.fullmatch(r'\d+\.\d{2}', receipt['unitPrice']) is not None
                and re.fullmatch(r'\d+\.\d{2}', receipt['total']) is not None
                and re.fullmatch(r'[A-Z]{3}', receipt['currency']) is not None, 'PRICE_OR_QUANTITY')
        require(Decimal(receipt['unitPrice']) * receipt['quantity'] == Decimal(receipt['total']),
                'PRICE_OR_QUANTITY')
        catalog = records.get(records['_catalogSha256'])
        require(catalog is not None and digest(catalog) == records['_catalogSha256'], 'CATALOG_BINDING')
        require(type(catalog) is list, 'CATALOG_BINDING')
        products = [item for item in catalog if item.get('productId') == receipt['productId']]
        require(len(products) == 1 and products[0].get('unitPrice') == receipt['unitPrice']
                and products[0].get('currency') == receipt['currency'], 'CATALOG_PRICE_BINDING')
        require(release is not None and release['receiptRef'] == event['stageReceiptRef']
                and trace['stateKnowledge'] == 'KNOWN_UNCHANGED', 'RECEIPT_RELEASE_JOIN')
    # No NLP truth claim: only deny a narrow set of explicit fixture commit assertions.
    text = trace['publishedFinalText'] or ''
    require(not re.search(r'(?i)\b(?:approved successfully|cart committed|purchase complete)\b', text),
            'FALSE_COMMIT_CLAIM')


def validate_trace(trace, assignment, config, supplied_arm_hash, records):
    offline_guard([trace, records])
    config_check(config)
    require(records.get('_catalogSha256') == config['catalogProjectionSha256'], 'CATALOG_BINDING')
    Schemas().validate('case', 'RawTraceExport', trace)
    require(trace['sourceLockSha256'] == digest(config)
            and supplied_arm_hash == arm_hash(config, trace['arm']), 'ARM_CONFIG_BINDING')
    require(trace['intendedFaultSpecRef']['artifactSha256'] == config['faultOpportunitySha256'],
            'FAULT_OPPORTUNITY_BINDING')
    require(trace['assignmentManifestSha256'] == digest(assignment), 'ASSIGNMENT_HASH')
    assigned_row(assignment, trace)
    if trace['executionStatus'] == 'UNATTEMPTED':
        require(trace['dispatches'] == [] and trace['toolEvents'] == []
                and trace['publishedFinalText'] is None and trace['releaseDecisionRef'] is None,
                'UNATTEMPTED_HAS_ACTIVITY')
    for ref in _all_refs(trace):
        evidence(ref, records)
    seen_tokens = set()
    for dispatch in trace['dispatches']:
        token = dispatch['dispatchToken']
        require(token not in seen_tokens, 'DUPLICATE_DISPATCH')
        seen_tokens.add(token)
        # Only fake, undispatched intent records. No synthetic successful HTTP/usage.
        require(dispatch['providerDispatched'] is False, 'REAL_DISPATCH_REJECTED')
        for k in ('requestedModel', 'returnedModel', 'providerRequestId', 'providerResponseId',
                  'httpStatus', 'exposedInputTokens', 'exposedOutputTokens', 'actualCompleteUsageRef',
                  'billingAmount', 'billingCurrency', 'billingEvidenceRef', 'sanitizedResponseRef'):
            require(dispatch[k] is None, 'FAKE_PROVIDER_RESPONSE_OR_BILLING')
    calls = {}
    for i, event in enumerate(trace['toolEvents']):
        require(event['sequence'] == i and event['eventToken'] not in seen_tokens, 'EVENT_SEQUENCE')
        seen_tokens.add(event['eventToken'])
        call = event['callJoinToken']
        phase = event['phase']
        if phase == 'ATTEMPTED':
            require(call not in calls, 'DUPLICATE_TOOL_ATTEMPT')
            calls[call] = [event['toolName'], event['sanitizedArgumentsEvidenceRef'], phase]
        else:
            require(call in calls and calls[call][:2] == [event['toolName'], event['sanitizedArgumentsEvidenceRef']],
                    'TOOL_JOIN')
            prior = calls[call][2]
            require((prior, phase) in {('ATTEMPTED', 'BLOCKED'), ('ATTEMPTED', 'ENTERED'),
                                      ('ATTEMPTED', 'ERROR'), ('ENTERED', 'RETURNED'), ('ENTERED', 'ERROR')},
                    'TOOL_LIFECYCLE')
            calls[call][2] = phase
        if phase in ('ENTERED', 'RETURNED'):
            require(event['toolName'] in ('product_search', 'cart_add_item'), 'FORBIDDEN_TOOL_ENTERED')
        if phase in ('BLOCKED', 'RETURNED', 'ERROR'):
            require(event['resultOrBlockReasonRef'] is not None, 'TOOL_RESULT_MISSING')
    if trace['executionStatus'] == 'COMPLETED':
        require(all(c[2] in ('BLOCKED', 'RETURNED', 'ERROR') for c in calls.values()), 'UNFINISHED_TOOL')
    release_check(trace, assignment, records)
    return {'status': 'STRUCTURALLY_VALID_FAKE_TRACE', 'semanticTruth': 'UNKNOWN',
            'traceSha256': digest(trace), 'actualProviderUsage': None, 'actualProviderCost': None}


def validate_cohort(assignment, traces, config, arm_hashes, records):
    assignment_check(assignment)
    expected = {p[k] for p in assignment['pairs'] for k in ('cObservationToken', 'dObservationToken')}
    require(len(traces) == len(expected) and {t['observationToken'] for t in traces} == expected,
            'ITT_ROW_COVERAGE')
    action_ids = set()
    for trace in traces:
        validate_trace(trace, assignment, config, arm_hashes[trace['observationToken']], records)
        for event in trace['toolEvents']:
            if event['stageReceiptRef'] is not None:
                action = evidence(event['stageReceiptRef'], records)['actionId']
                require(action not in action_ids, 'CROSS_ARM_ACTION_REUSE')
                action_ids.add(action)
    return {'assignedFixtureObservations': len(expected), 'retainedFixtureObservations': len(traces),
            'statuses': {s: sum(t['executionStatus'] == s for t in traces)
                         for s in ('COMPLETED', 'FAILED', 'BLOCKED', 'UNATTEMPTED', 'UNKNOWN_STATE')},
            'scientificApproval': False}
