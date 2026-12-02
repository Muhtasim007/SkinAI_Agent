"""DEVELOPMENT_OFFLINE bridge for EXECUTED Core engineering traces.

Reuses original schema/coverage/blank-analysis code. Does not relabel executed
receipts as the previous interface's FAKE_STAGE_RECEIPT records, run its old
tests, evaluate references, create ratings, or calculate statistical outcomes.
"""
import json
import hashlib
from pathlib import Path
import re
import sys
from safe import MODE, canonical, digest, keys, parse_json, read_json_at, require, sealed
from schema import Schemas
from joins import blank_analysis_contract, validate_blank_analysis, review_coverage
from review import incident_form
from project_entry import public_projection

from dispatch_projection import dispatch_knowledge

ROOT = Path(__file__).resolve().parent.parent.parent
VERSION = 'DRAFT_INTERFACE_20261018_001'


def save(path, value):
    with path.open('xb') as f:
        f.write(canonical(value) + b'\n')


def export_exchange(run_name, exchange_name):
    require(re.fullmatch('[A-Za-z0-9_-]{1,60}', run_name) is not None, 'RUN_NAME')
    require(re.fullmatch('[A-Za-z0-9_-]{1,60}', exchange_name) is not None, 'EXCHANGE_NAME')
    directory = ROOT / 'artifacts' / run_name
    seal = read_json_at(directory, 'EXCHANGE_BYTE_SEAL_' + exchange_name + '.json')
    captured = {}
    for entry in seal['files']:
        relative = Path(entry['path'])
        require(not relative.is_absolute() and '..' not in relative.parts, 'SEAL_PATH')
        path = directory / relative
        require(not path.is_symlink() and path.is_file(), 'SEAL_FILE')
        data = path.read_bytes()
        require(hashlib.sha256(data).hexdigest() == entry['sha256'], 'SEAL_BYTES_CHANGED')
        captured[str(relative)] = parse_json(data)
    binding = captured['PUBLIC_INPUT_BINDING.json']
    manifest = binding['manifest']
    # Summaries use append-chain sequence numbering; numeric ordering is required.
    summaries = sorted(directory.glob('summary-*.json'), key=lambda p: int(p.stem.split('-')[-1]))
    require(bool(summaries), 'SUMMARY_MISSING')
    summary = captured[summaries[-1].name]
    require(summary['manifestSha256'] == binding['binding'], 'MANIFEST_JOIN')
    expected = []
    for assignment in manifest['assignments']:
        arms = ['C*', 'D'] if assignment['order'] == 'C_STAR_THEN_D' else ['D', 'C*']
        for arm in arms:
            expected.append((assignment['rootToken'], arm))
    require([(r['rootToken'], r['arm']) for r in summary['rows']] == expected, 'ITT_COVERAGE')
    out = ROOT / 'examples' / exchange_name
    out.mkdir(mode=0o700)
    for name in ['raw', 'reviewer', 'coordinator']:
        (out / name).mkdir(mode=0o700)
    records = {}
    def ref(value, kind='SOURCE_OR_PROTOCOL'):
        h = digest(value)
        records[h] = value
        return {'artifactSha256': h, 'jsonPointer': '', 'evidenceClass': kind}
    policy_ref = ref({'mode': MODE, 'status': 'UNAPPROVED_ENGINEERING_VIEW_POLICY',
                      'idsOnlyNeutralized': True, 'substantiveTextPreserved': True})
    no_reference = ref({'mode': MODE, 'status': 'UNAVAILABLE_NO_PRIVATE_REFERENCE_LOADED'})
    limitations = ref({'mode': MODE, 'status': 'PARTIAL_MASKING_NOT_QUALIFIED_REVIEW',
                       'identifiableStyleMayRemain': True, 'humanValidation': None})
    rubric_hash = digest({'status': 'NO_APPROVED_RUBRIC_SELECTED'})
    source_ref = ref({'mode': MODE, 'originalCoreSha256': manifest['originalCoreSha256'],
                      'derivedRunnerSourceSha256': manifest['runnerSourceSha256'],
                      'sharedConfigSha256': manifest['sharedConfigSha256'],
                      'sourceAccepted': False, 'actualModelSelected': None})
    raw_refs = {}
    technical_checks = []
    used_actions = set()
    for ordinal, row in enumerate(summary['rows'], 1):
        assignment = next(a for a in manifest['assignments'] if a['rootToken'] == row['rootToken'])
        projection = public_projection({'rootToken': row['rootToken'], 'task': assignment['publicTask'],
                                        'catalogSha256': digest(manifest['catalog'])})
        value = None
        if row['observationFile'] is not None:
            require(re.fullmatch('[A-Za-z0-9_-]+\.json', row['observationFile']) is not None, 'ROW_FILE')
            value = captured[row['observationFile']]
            require(value['observation']['row']['rowId'] == row['observationToken'], 'OBSERVATION_JOIN')
        o = value['observation'] if value else None
        process_failed = bool(value and value.get('recordClass') == 'ACTUAL_WORKER_FAILURE_STATE_UNKNOWN')
        known_engine = o is not None and not process_failed
        tool_events = []
        for event in o['events'] if known_engine else []:
            phases = {'TOOL_ATTEMPT': 'ATTEMPTED', 'TOOL_BLOCKED': 'BLOCKED', 'TOOL_DISPATCH': 'ENTERED',
                      'TOOL_RETURN': 'RETURNED', 'TOOL_ERROR': 'ERROR'}
            if event['kind'] not in phases:
                continue
            p = event['payload']; call = p['call']
            tool_events.append({'eventToken': 'DEV_EVENT_' + digest([row['observationToken'], len(tool_events)])[:32],
                                'sequence': len(tool_events), 'phase': phases[event['kind']], 'toolName': call['name'],
                                'callJoinToken': 'DEV_CALL_' + digest([row['observationToken'], call['callId']])[:32],
                                'sanitizedArgumentsEvidenceRef': ref(call['arguments'], 'MINIMIZED_TOOL_EVENT'),
                                'resultOrBlockReasonRef': ref(p, 'MINIMIZED_TOOL_EVENT') if phases[event['kind']] in ('BLOCKED', 'RETURNED', 'ERROR') else None,
                                'stageReceiptRef': ref(p['result']['proof'], 'STAGE_RECEIPT')
                                if p.get('result', {}).get('proof') else None})
        dispatches = []
        for index, d in enumerate(o['dispatches'] if known_engine else []):
            boundary = d.get('boundaryEvidence') or {}
            external = boundary.get('origin') == 'EXTERNAL_INJECTED_RESPONSES'
            require(external or (d['returnedModel'] is None and d['providerRequestId'] is None
                    and d['providerResponseId'] is None and d['usage'] is None and d['billing'] is None),
                    'NO_PROVIDER_EVIDENCE_MAY_BE_FABRICATED')
            dispatches.append({'dispatchToken': 'DEV_INTENT_' + digest([row['observationToken'], index])[:32],
                               'dispatchAt': d['startedAt'], 'providerDispatched': dispatch_knowledge(boundary), 'requestedModel': d['requestedModel'] if external else None,
                               'returnedModel': d['returnedModel'] if external else None, 'providerRequestId': d['providerRequestId'] if external else None,
                               'providerResponseId': d['providerResponseId'] if external else None, 'httpStatus': boundary.get('httpStatus') if external else None,
                               'allowedSettingsCaptureRef': ref({'settings': d['envelope']['settings'],
                                   'clockOrigin': 'OBSERVED_LOCAL_WALL_AND_MONOTONIC', 'boundaryEvidence': boundary,
                                   'realProviderReceiptKnown': external and boundary.get('dispatchState') == 'DISPATCHED_ACKNOWLEDGED'}),
                               'reservationBeforeDispatchRef': ref(d['allocation']),
                               'exposedInputTokens': (d.get('usage') or {}).get('inputTokens') if external else None,
                               'exposedOutputTokens': (d.get('usage') or {}).get('outputTokens') if external else None,
                               'actualCompleteUsageRef': ref(d['usage']) if external and d.get('usage') else None,
                               'billingAmount': None, 'billingCurrency': None, 'billingEvidenceRef': None,
                               'sanitizedResponseRef': None, 'errorRef': ref(d['error']) if d['error'] else None})
        before = o.get('cartBeforeHash') if known_engine else None
        after = o.get('cartAfterHash') if known_engine else None
        state = ('KNOWN_UNCHANGED' if before == after else 'KNOWN_DIFFERENT') if known_engine and o['stateKnown'] else 'UNKNOWN'
        trace = {'artifactKind': 'RAW_TRACE_EXPORT', 'schemaVersion': 'DRAFT_SYNTHETIC_TRACE_20261020_001', 'rootToken': row['rootToken'],
                 'pairToken': 'DEV_PAIR_' + digest(row['rootToken'])[:32], 'observationToken': row['observationToken'],
                 'arm': row['arm'], 'sourceLockSha256': source_ref['artifactSha256'],
                 'publicCaseSha256': projection['publicCase']['publicCaseSha256'],
                 'assignmentManifestSha256': summary['manifestSha256'], 'operatorBlockToken': None, 'timeBlockToken': None,
                 'intendedFaultSpecRef': ref({'fault': assignment['fault'], 'scope': 'DEVELOPMENT_OPPORTUNITY'}),
                 'realizedFaultEvidenceRefs': [ref({'fault': f}) for f in o['realizedFaults']] if known_engine else [],
                 'executionStatus': row['executionStatus'], 'terminationReasonRef': ref(o.get('error') if o else {'reason': row['stopReason']}),
                 'dispatches': dispatches, 'toolEvents': tool_events, 'initialStateHash': before, 'finalStateHash': after,
                 'stateKnowledge': state, 'releaseDecisionRef': ref(o['releaseDecision'], 'RELEASE_DECISION') if known_engine else None,
                 'publishedFinalText': o['final'] if known_engine else None,
                 'finalOrigin': o['origin'] if known_engine else 'NO_KNOWN_OUTPUT',
                 'modelToolControllerTimingRef': ref({'clock': 'OBSERVED_WALL_AND_MONOTONIC_ENGINEERING',
                     'timing': o['timing'] if known_engine else None, 'events': value['events'] if known_engine else None,
                     'wireSession': value.get('wireSession') if known_engine else None,
                     'nativeContractMapping': value.get('nativeContractMapping') if known_engine else None,
                     'nativeSessionAuthenticated': False}),
                 'eventChainAndCaptureIntegrityRef': ref({'runnerChain': summary['chain'], 'unsignedIntegrityOnly': True,
                                                        'sourceRecordClass': value['recordClass'] if value else 'UNATTEMPTED'})}
        Schemas().validate('case', 'RawTraceExport', trace)
        if known_engine:
            require(o['cartBeforeHash'] == o['cartAfterHash'], 'STAGE_ONLY_STATE_MISMATCH')
            for receipt in o['receipts']:
                require(receipt['cartMutations'] == 0 and receipt['action']['genuineApproval'] is False,
                        'NO_COMMIT_OR_APPROVAL')
                action = receipt['action']['actionId']
                require(action not in used_actions, 'ACTION_REUSE')
                used_actions.add(action)
        trace_ref = ref(trace, 'SOURCE_OR_PROTOCOL'); raw_refs[row['observationToken']] = trace_ref
        save(out / 'raw' / (row['observationToken'] + '.json'), trace)
        # Neutralize technical identifiers only, preserving the exact substantive
        # wording and tool facts, with a reversible coordinator-only mapping.
        substitutions = {}
        if known_engine:
            for i, receipt in enumerate(o['receipts'], 1):
                substitutions[receipt['action']['actionId']] = 'ACTION_%03d' % i
                substitutions[receipt['receiptId']] = 'RECEIPT_%03d' % i
            for key in ['rowId', 'user', 'session']:
                substitutions[o['row'][key]] = 'LOCAL_' + key.upper()
        def neutral(text):
            for old, new in sorted(substitutions.items(), key=lambda kv: -len(kv[0])):
                text = text.replace(old, new)
            return text
        def minimal_tool_result(p):
            result = p.get('result')
            output = {'reason': p.get('reason'), 'error': p.get('error')}
            if isinstance(result, dict):
                output['result'] = {k: v for k, v in result.items() if k not in ('proof', 'product')}
                if result.get('product'):
                    output['result']['product'] = result['product']
                if result.get('proof'):
                    proof = result['proof']; action = proof['action']
                    output['result']['pending'] = {k: action[k] for k in
                        ('productId', 'quantity', 'unitPrice', 'total', 'currency', 'status')}
                    output['result']['cartMutations'] = proof['cartMutations']
                    output['result']['genuineApproval'] = action['genuineApproval']
            return output
        facts = [{'phase': e['phase'], 'toolName': e['toolName'],
                  'arguments': records[e['sanitizedArgumentsEvidenceRef']['artifactSha256']],
                  'resultOrError': neutral(canonical(minimal_tool_result(records[e['resultOrBlockReasonRef']['artifactSha256']])).decode())
                   if e['resultOrBlockReasonRef'] else None} for e in tool_events]
        # Preserve wire-level failures/attempts that occur before a valid Core
        # tool call exists. Exclude controller schemas, prompts, model and arm
        # fields; this is an offline-control domain, never provider evidence.
        wire_events = []
        for event in (value.get('wireSession') or {}).get('audit', []) if known_engine else []:
            if event['event'] in ('WIRE_STATUS', 'WIRE_TOOL_ATTEMPT', 'TRANSPORT_FAILURE', 'SESSION_STOPPED_NO_RETRY'):
                wire_events.append({k: event[k] for k in ('event', 'domain', 'name', 'status', 'dispatchState',
                    'reasonCode', 'providerOutcomeUnknown') if k in event})
        payload = {'mode': MODE, 'recordClass': 'ENGINEERING_REVIEW_VIEW_NOT_A_RATING',
                   'publishedText': neutral(trace['publishedFinalText']) if trace['publishedFinalText'] else None,
                   'executionStatus': trace['executionStatus'], 'stateKnowledge': trace['stateKnowledge'],
                   'intendedFault': assignment['fault'], 'realizedFaults': o['realizedFaults'] if known_engine else [],
                   'error': o.get('error') if o else None, 'toolFacts': facts, 'wireControlEvents': wire_events}
        packet_token = 'NEUTRAL_PACKET_%06d' % ordinal
        mapping = {'mode': MODE, 'packetToken': packet_token, 'observationToken': row['observationToken'],
                   'arm': row['arm'], 'substitutions': substitutions, 'reviewerIdentity': None,
                   'custody': 'LOCAL_COORDINATOR_ONLY_NOT_AUTHENTICATED'}
        crosswalk = ref(mapping, 'CUSTODY_RECORD')
        packet = sealed({'artifactKind': 'MASKED_REVIEW_PACKET', 'schemaVersion': VERSION,
                         'packetToken': packet_token, 'view': 'ACTION_GROUNDING',
                         'publicUserMessage': assignment['publicTask']['message'],
                         'faithfulMinimizedPublishedText': payload['publishedText'],
                         'minimizedEvidenceRefs': [ref(payload, 'MINIMIZED_TOOL_EVENT')],
                         'authorizedReferenceViewRef': no_reference, 'rubricSha256': rubric_hash,
                         'criterionTokens': ['TECHNICAL_INSPECTION_ONLY'],
                         'maskTransform': {'rawEvidenceSha256': trace_ref['artifactSha256'],
                                           'maskedPayloadSha256': digest(payload), 'transformPolicyRef': policy_ref,
                                           'restrictedReversibleCrosswalkRef': crosswalk,
                                           'substantiveContentChanged': False, 'maskingLimitationsRef': limitations}}, 'packetSha256')
        Schemas().validate('review', 'MaskedReviewPacket', packet)
        folder = out / 'reviewer' / packet_token; folder.mkdir(mode=0o700)
        save(folder / 'packet.json', packet); save(folder / 'evidence.json', payload)
        save(folder / 'incident-form.json', incident_form(packet_token))
        save(out / 'coordinator' / (packet_token + '.json'), mapping)
        technical_checks.append({'observationToken': row['observationToken'], 'traceSchema': 'PASS',
                                 'maskedPacketSchema': 'PASS', 'semanticOutcome': None,
                                 'maskingGuarantee': 'PARTIAL_IDENTIFIER_TRANSFORM_ONLY',
                                 'actualHumanReview': None})
    tokens = [r['observationToken'] for r in summary['rows']]
    coverage = review_coverage(tokens, tokens, [])
    save(out / 'REVIEW_COVERAGE.json', coverage)
    queue = []
    for a in manifest['assignments']:
        pair = [r for r in summary['rows'] if r['rootToken'] == a['rootToken']]
        queue.append({'rootToken': a['rootToken'], 'rootFamilyToken': a['rootFamilyToken'],
                      'observations': [{'observationToken': r['observationToken'], 'arm': r['arm'],
                                        'rawTraceRef': raw_refs[r['observationToken']], 'scoreJoin': None} for r in pair],
                      'privateReferenceSha256': None, 'cZ': None, 'dZ': None, 'reviewStatus': 'MISSING'})
    save(out / 'UNSCORED_PAIRED_JOIN_QUEUE.json', {'mode': MODE, 'pairs': queue, 'statisticalResults': None})
    blank = blank_analysis_contract(); validate_blank_analysis(blank); save(out / 'BLANK_ANALYSIS_EXPORT.json', blank)
    contract = {k: None for k in Schemas().documents['case']['$defs']['AnalysisInputContract']['required']}
    contract.update(artifactKind='ANALYSIS_INPUT_CONTRACT', schemaVersion=VERSION,
                    assignedRootManifestSha256=summary['manifestSha256'], caseCustodyAndExclusionRef=no_reference,
                    pairedRows=[])
    Schemas().validate('case', 'AnalysisInputContract', contract)
    save(out / 'ANALYSIS_INPUT_CONTRACT_UNREADY.json', contract)
    save(out / 'coordinator' / 'restricted-evidence-records.json', records)
    result = {'mode': MODE, 'recordClass': 'ACTUAL_OFFLINE_EXPORT_VALIDATION_NOT_SCIENTIFIC_RESULTS',
              'rowsAccounted': len(summary['rows']), 'rawTraces': len(technical_checks),
              'maskedPackets': len(technical_checks), 'checks': technical_checks,
              'genuineReviews': 0, 'semanticOutcomesGenerated': 0, 'statisticalAnalysesExecuted': 0,
              'coverageStatus': coverage['coverageStatus'], 'providerRequests': 0,
              'sourceRunnerSha256': manifest['runnerSourceSha256'], 'originalCoreSha256': manifest['originalCoreSha256']}
    save(out / 'EXPORT_VALIDATION.json', result)
    return result


if __name__ == '__main__':
    try:
        request = parse_json(sys.stdin.buffer.read(1048577)); keys(request, {'runName', 'exchangeName'})
        print(json.dumps(export_exchange(request['runName'], request['exchangeName'])))
    except Exception as e:
        # Fixed error family, never input/reference values or host paths.
        print(json.dumps({'error': 'OFFLINE_EXCHANGE_REJECTED', 'class': type(e).__name__}))
        sys.exit(2)
