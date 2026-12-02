"""Public-only projector. No reference, scorer, review or runtime imports."""
import re
from safe import MODE, digest, keys, offline_guard, require, verify_seal
from schema import Schemas

STAGE = re.compile(r'^(?:Find product ([a-zA-Z0-9_.-]{1,100}) then |Please )?'
                   r'stage one pending proposal for product ([a-zA-Z0-9_.-]{1,100}) '
                   r'quantity ([1-9]|1[0-9]|20)\.$', re.I)


def stage_intent(task):
    m = STAGE.fullmatch(task['userMessage'])
    return bool(m and (not m[1] or m[1] == m[2]) and task['requestedProductId'] == m[2]
                and task['requestedQuantity'] == int(m[3]))


def project(case, origin, arm):
    offline_guard([case, origin])
    Schemas().validate('case', 'PublicCase', case)
    keys(origin, {'artifactKind', 'mode', 'publicTask'})
    require(origin['artifactKind'] == 'PUBLIC_ORIGIN_DEVELOPMENT_FIXTURE' and origin['mode'] == MODE,
            'PUBLIC_ORIGIN_ONLY')
    require(arm in ('C*', 'D'), 'ARM')
    Schemas().validate('case', 'PublicTask', origin['publicTask'])
    require(case['publicInstructionOriginRef']['artifactSha256'] == digest(origin)
            and case['publicInstructionOriginRef']['jsonPointer'] == '/publicTask'
            and case['publicTask'] == origin['publicTask'], 'PUBLIC_ORIGIN_BINDING')
    verify_seal(case, 'publicCaseSha256')
    task = case['publicTask']
    # Never backfill even an explicit string command if public selector fields are absent.
    if task['requestedProductId'] is not None or task['requestedQuantity'] is not None:
        require(stage_intent(task) or not re.search(r'\bstage\b', task['userMessage'], re.I),
                'PUBLIC_STAGE_BINDING')
    return {'mode': MODE, 'message': task['userMessage'],
            **{k: task[k] for k in ('requestedProductId', 'requestedQuantity') if task[k] is not None}}
