"""Closed-dialect validator for the TWO byte-bound supplied draft schemas.

Not a general Draft 2020-12 implementation or metaschema certificate. Every
assertion keyword used in these documents is implemented; unknown keywords,
remote refs and unsupported formats fail closed. No schema/network resolution.
"""
import datetime
import hashlib
import re
from pathlib import Path
from safe import Rejected, canonical, parse_json, require

DOCUMENTS = {
    'case': ('SYNTHETIC_CORE_EXCHANGE_SCHEMA.json',
             '6e9e923e1b183cb24ff322d80067f014ae1cd362e9ee2eddc0c6a2863f599b06'),
    'review': ('MASKED_HUMAN_REVIEW_EXCHANGE_SCHEMA.json',
               '4eb4dc690ab506ff39a664e164d67445ce3ddcaa659dec5b86f33689bcc9a9db'),
}
ASSERTIONS = {'$ref', 'type', 'const', 'enum', 'properties', 'required',
              'additionalProperties', 'items', 'minItems', 'maxItems', 'uniqueItems',
              'minLength', 'maxLength', 'pattern', 'minimum', 'maximum',
              'exclusiveMinimum', 'format', 'anyOf', 'oneOf', 'allOf', 'if', 'then', 'else'}
ANNOTATIONS = {'$schema', '$id', '$defs', 'title', 'description'}


def audit_dialect(schema):
    require(type(schema) is dict, 'UNSUPPORTED_SCHEMA')
    require(all(k in ASSERTIONS | ANNOTATIONS or k.startswith('x-') for k in schema),
            'UNSUPPORTED_SCHEMA_KEYWORD')
    if '$ref' in schema:
        require(re.fullmatch(r'#\/\$defs\/[A-Za-z]+', schema['$ref']) is not None,
                'NONLOCAL_SCHEMA_REF')
    if 'format' in schema:
        require(schema['format'] == 'date-time', 'UNSUPPORTED_FORMAT')
    if 'additionalProperties' in schema:
        require(type(schema['additionalProperties']) is bool, 'UNSUPPORTED_SCHEMA')
    for k in ('properties', '$defs'):
        for child in schema.get(k, {}).values():
            audit_dialect(child)
    for k in ('items', 'if', 'then', 'else'):
        if k in schema:
            audit_dialect(schema[k])
    for k in ('anyOf', 'oneOf', 'allOf'):
        for child in schema.get(k, []):
            audit_dialect(child)


def _type(value, kind):
    return {'object': type(value) is dict, 'array': type(value) is list,
            'string': type(value) is str, 'integer': type(value) is int,
            'number': type(value) in (int, float), 'boolean': type(value) is bool,
            'null': value is None}.get(kind, False)


def matches(value, s, document):
    if '$ref' in s and not matches(value, document['$defs'][s['$ref'].split('/')[-1]], document):
        return False
    if 'type' in s:
        kinds = s['type'] if type(s['type']) is list else [s['type']]
        if not any(_type(value, kind) for kind in kinds):
            return False
    if 'const' in s and canonical(value) != canonical(s['const']):
        return False
    if 'enum' in s and not any(canonical(value) == canonical(e) for e in s['enum']):
        return False
    if type(value) is dict:
        if not set(s.get('required', [])).issubset(value):
            return False
        props = s.get('properties', {})
        if s.get('additionalProperties') is False and not set(value).issubset(props):
            return False
        if any(not matches(value[k], child, document) for k, child in props.items() if k in value):
            return False
    if type(value) is list:
        if len(value) < s.get('minItems', 0) or len(value) > s.get('maxItems', float('inf')):
            return False
        if s.get('uniqueItems') and len({canonical(x) for x in value}) != len(value):
            return False
        if 'items' in s and not all(matches(x, s['items'], document) for x in value):
            return False
    if type(value) is str:
        if len(value) < s.get('minLength', 0) or len(value) > s.get('maxLength', float('inf')):
            return False
        if 'pattern' in s and re.search(s['pattern'], value) is None:
            return False
        if s.get('format') == 'date-time':
            # Closed RFC3339 subset: no leap seconds; timezone is mandatory.
            if not re.fullmatch(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})', value):
                return False
            try:
                datetime.datetime.fromisoformat(value.replace('Z', '+00:00'))
            except ValueError:
                return False
    if type(value) in (int, float):
        if value < s.get('minimum', -float('inf')) or value > s.get('maximum', float('inf')):
            return False
        if 'exclusiveMinimum' in s and value <= s['exclusiveMinimum']:
            return False
    for k, valid in [('anyOf', lambda xs: any(xs)), ('oneOf', lambda xs: sum(xs) == 1),
                     ('allOf', lambda xs: all(xs))]:
        if k in s and not valid([matches(value, child, document) for child in s[k]]):
            return False
    if 'if' in s:
        child = s.get('then' if matches(value, s['if'], document) else 'else', {})
        if not matches(value, child, document):
            return False
    return True


class Schemas:
    def __init__(self):
        self.documents = {}
        for key, (name, expected) in DOCUMENTS.items():
            data = (Path(__file__).parent / 'schemas' / name).read_bytes()
            require(hashlib.sha256(data).hexdigest() == expected, 'SCHEMA_BYTES_CHANGED')
            document = parse_json(data)
            audit_dialect(document)
            self.documents[key] = document

    def validate(self, family, definition, value):
        canonical(value)
        require(family in self.documents and definition in self.documents[family]['$defs'],
                'SCHEMA_SELECTION')
        d = self.documents[family]
        require(matches(value, d['$defs'][definition], d), 'SCHEMA_REJECTED')
        return value
