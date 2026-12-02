"""DEVELOPMENT_OFFLINE public schema connection. No private/reference input port."""
import sys
from safe import MODE, canonical, digest, keys, offline_guard, parse_json, sealed
from public import project
from schema import Schemas


def public_projection(value):
    offline_guard(value)
    keys(value, {'rootToken', 'task', 'catalogSha256'})
    task = value['task']
    allowed = {'mode', 'message', 'requestedProductId', 'requestedQuantity'}
    if not isinstance(task, dict) or set(task) - allowed or task.get('mode') != MODE:
        raise ValueError('PUBLIC_TASK_ONLY')
    public = {'userMessage': task['message'], 'requestedProductId': task.get('requestedProductId'),
              'requestedQuantity': task.get('requestedQuantity')}
    Schemas().validate('case', 'PublicTask', public)
    origin = {'artifactKind': 'PUBLIC_ORIGIN_DEVELOPMENT_FIXTURE', 'mode': MODE, 'publicTask': public}
    case = sealed({'artifactKind': 'PUBLIC_CASE', 'schemaVersion': 'DRAFT_INTERFACE_20261018_001',
                   'rootToken': value['rootToken'], 'publicTask': public,
                   'publicInstructionOriginRef': {'artifactSha256': digest(origin), 'jsonPointer': '/publicTask',
                                                  'evidenceClass': 'SOURCE_OR_PROTOCOL'},
                   'permittedCatalogSnapshotSha256': value['catalogSha256'],
                   'syntheticStateTemplateRef': {'artifactSha256': digest({'cart': None}), 'jsonPointer': '',
                                                'evidenceClass': 'STATE_HASH'}}, 'publicCaseSha256')
    c = project(case, origin, 'C*')
    if c != project(case, origin, 'D'):
        raise ValueError('PROJECTION_PARITY')
    return {'projectedTask': c, 'publicCase': case, 'publicOrigin': origin}


if __name__ == '__main__':
    try:
        sys.stdout.buffer.write(canonical(public_projection(parse_json(sys.stdin.buffer.read(1048577)))) + b'\n')
    except Exception:
        sys.stdout.write('{"error":"PUBLIC_PROJECTION_REJECTED"}\n')
        sys.exit(2)
