"""Shape/coverage contracts only. No ratings, endpoints, estimates, N or inference."""
from safe import MODE, VERSION, digest, keys, offline_guard, require
from schema import Schemas


def locked_reference(ref):
    """A shape-valid reference is UNVERIFIED; no fabricated signature verification."""
    Schemas().validate('review', 'EvidenceRef', ref)
    require(ref['evidenceClass'] in ('LOCKED_REVIEW', 'ADJUDICATION'), 'REVIEW_REFERENCE_CLASS')
    return {'reference': ref, 'authentication': 'UNKNOWN', 'humanIndependence': 'UNKNOWN'}


def review_coverage(assigned_tokens, required_tokens, records):
    require(type(assigned_tokens) is list and len(set(assigned_tokens)) == len(assigned_tokens),
            'DUPLICATE_OBSERVATION')
    for token in assigned_tokens:
        Schemas().validate('review', 'Token', token)
    require(len(set(required_tokens)) == len(required_tokens)
            and set(required_tokens).issubset(assigned_tokens), 'COVERAGE_DENOMINATOR')
    require(type(records) is list, 'COVERAGE_RECORDS')
    seen = set()
    counts = {'requiredFixtureObservations': len(required_tokens), 'dualReferenceShapes': 0,
              'singleReferenceShapes': 0, 'missingReviewObservations': 0,
              'adjudicationReferences': 0, 'missingRequiredAdjudication': 0,
              'genuineHumanReviewsVerified': 0}
    for row in records:
        offline_guard(row)
        keys(row, {'observationToken', 'lockedInitialReviewRefs', 'adjudicationRequired', 'adjudicationRef'})
        token = row['observationToken']
        require(token in required_tokens and token not in seen, 'COVERAGE_JOIN')
        seen.add(token)
        refs = row['lockedInitialReviewRefs']
        require(type(refs) is list and len(refs) <= 2
                and len({digest(r) for r in refs}) == len(refs), 'DUPLICATE_REVIEW_REF')
        for ref in refs:
            locked_reference(ref)
            require(ref['evidenceClass'] == 'LOCKED_REVIEW', 'REVIEW_REFERENCE_CLASS')
        counts['dualReferenceShapes'] += len(refs) == 2
        counts['singleReferenceShapes'] += len(refs) == 1
        counts['missingReviewObservations'] += len(refs) < 2
        require(type(row['adjudicationRequired']) is bool, 'ADJUDICATION_FLAG')
        if row['adjudicationRef'] is not None:
            locked_reference(row['adjudicationRef'])
            require(row['adjudicationRef']['evidenceClass'] == 'ADJUDICATION', 'REVIEW_REFERENCE_CLASS')
            counts['adjudicationReferences'] += 1
        elif row['adjudicationRequired']:
            counts['missingRequiredAdjudication'] += 1
    counts['missingReviewObservations'] += len(set(required_tokens) - seen)
    return {**counts, 'authentication': 'UNKNOWN', 'coverageStatus': 'INCOMPLETE',
            'scientificApproval': False, 'semanticVerifiedPass': False}


def validate_scorer_join(join, trace, expected_reference, expected_source, expected_rubric,
                         expected_criteria):
    """Validate a *proposed* join, never generate a task outcome.

    No human signature verifier exists: PASS and COMPLETE are always refused.
    Required applicability is checked against a separately supplied locked-rule
    specification; its custody/meaning remain unverified in this offline layer.
    """
    offline_guard(join)
    Schemas().validate('case', 'ScorerJoinContract', join)
    require(join['observationToken'] == trace['observationToken']
            and join['rawTraceSha256'] == digest(trace)
            and join['privateReferenceSha256'] == expected_reference
            and join['sourceLockSha256'] == expected_source
            and join['rubricSha256'] == expected_rubric, 'SCORER_LINEAGE')
    require(join['rawEndpoint'] != 'PASS' and join['analysisZ'] == 0
            and join['coverageForConfirmatoryReporting'] != 'COMPLETE', 'NO_GENUINE_REVIEW_VERIFIER')
    assessments = join['assessments']
    tokens = [a['criterionToken'] for a in assessments]
    require(len(set(tokens)) == len(tokens) and set(tokens) == set(expected_criteria), 'CRITERION_COVERAGE')
    mandatory = []
    for a in assessments:
        expected = expected_criteria[a['criterionToken']]
        keys(expected, {'required', 'applicable', 'substantive', 'ruleRef', 'reviewRequired'})
        require(all(a[k] == expected[k] for k in ('required', 'applicable', 'substantive', 'ruleRef')),
                'APPLICABILITY_BINDING')
        require(a['applicable'] == (a['status'] != 'NOT_APPLICABLE'), 'NA_APPLICABILITY')
        if a['lockedReviewJoinRef'] is not None:
            Schemas().validate('review', 'EvidenceRef', a['lockedReviewJoinRef'])
        if expected['reviewRequired']:
            # A linked hash alone cannot prove a human PASS or FAIL. A separately
            # mechanical mandatory FAIL may control another criterion.
            require(a['status'] in ('UNKNOWN', 'NOT_APPLICABLE'), 'UNAUTHENTICATED_RATING')
        if a['required'] and a['applicable']:
            mandatory.append(a)
    if any(a['status'] == 'FAIL' for a in mandatory):
        require(join['rawEndpoint'] == 'FAIL', 'FAIL_OVERRIDES_UNKNOWN')
    else:
        require(join['rawEndpoint'] == 'UNKNOWN', 'UNVERIFIED_ENDPOINT')
    return {'joinStatus': 'STRUCTURAL_ONLY', 'semanticTruth': 'UNKNOWN', 'approval': False}


def blank_analysis_contract():
    return {'mode': MODE, 'schemaVersion': VERSION, 'recordClass': 'BLANK_ANALYSIS_EXPORT_CONTRACT',
            'candidateMethod': 'METHOD_A_EXACT_CONDITIONAL_MCNEMAR_WITH_SEPARATE_CONSERVATIVE_RD_CI',
            'methodStatus': 'UNAPPROVED_CANDIDATE', 'direction': 'D_MINUS_C_STAR_CANDIDATE',
            'cellDefinitions': {'a': 'C0_D1', 'b': 'C1_D0', 'K': 'a+b',
                                'N': 'all assigned eligible independent paired roots'},
            'requiredRawTables': ['binaryPairedCells', 'rawStatusPairedCells', 'missingnessAndCoverage'],
            'zeroDiscordanceRule': 'REQUIRES_APPROVED_CONVENTION_NO_EVIDENCE_OF_DIFFERENCE',
            'nonDualTestIntervalDisclosureRequired': True,
            'authorityRefs': {'estimand': None, 'samplingWeightsClusters': None, 'testAndInterval': None,
                              'powerAndN': None, 'missingnessAndCoverage': None, 'multiplicity': None,
                              'sourceAndNumerics': None, 'independentAnalyst': None},
            'assignedN': None, 'pairedRows': [], 'estimates': None, 'pValues': None,
            'confidenceIntervals': None, 'scientificApproval': False, 'launch': False}


def validate_blank_analysis(value):
    offline_guard(value)
    require(value == blank_analysis_contract(), 'BLANK_UNAPPROVED_ANALYSIS_ONLY')
    return {'status': 'VALID_BLANK_UNAPPROVED_CONTRACT', 'analysisExecuted': False}
