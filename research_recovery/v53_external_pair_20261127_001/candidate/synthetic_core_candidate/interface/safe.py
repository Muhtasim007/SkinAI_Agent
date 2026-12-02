"""DEVELOPMENT_OFFLINE. Pure integrity helpers; no authority or network adapter."""
import hashlib
import json
import math
import os
import re
import stat

MODE = 'DEVELOPMENT_OFFLINE'
VERSION = 'OFFLINE_INTERFACE_20261018_001'
CANDIDATE = '9ed03a1c2c6bf8e72cc99aa408bf791f878884a13b60e8587453345a15977158'


class Rejected(ValueError):
    """Only fixed codes cross an interface; never echo input values or paths."""
    def __init__(self, code='INVALID_INPUT'):
        self.code = code
        super().__init__(code)


def require(condition, code='INVALID_INPUT'):
    if not condition:
        raise Rejected(code)


def keys(value, expected):
    require(type(value) is dict and set(value) == set(expected), 'FIELD_WHITELIST')


def canonical(value):
    # Deliberately named Python canonical JSON v1, NOT RFC 8785/JCS or a signature.
    def check(v, depth=0):
        require(depth <= 64, 'JSON_LIMIT')
        if type(v) is dict:
            require(all(type(k) is str for k in v), 'JSON_TYPE')
            for x in v.values():
                check(x, depth + 1)
        elif type(v) is list:
            for x in v:
                check(x, depth + 1)
        elif type(v) is float:
            require(math.isfinite(v), 'JSON_NUMBER')
        else:
            require(v is None or type(v) in (str, int, bool), 'JSON_TYPE')
    check(value)
    try:
        return json.dumps(value, sort_keys=True, separators=(',', ':'),
                          ensure_ascii=False, allow_nan=False).encode('utf-8')
    except (ValueError, UnicodeError):
        raise Rejected('JSON_ENCODING') from None


def digest(value):
    return hashlib.sha256(canonical(value)).hexdigest()


def sealed(value, hash_field):
    return dict(value, **{hash_field: digest({k: v for k, v in value.items() if k != hash_field})})


def verify_seal(value, hash_field):
    require(value.get(hash_field) == sealed(value, hash_field)[hash_field], 'HASH_BINDING')


def parse_json(data):
    require(type(data) is bytes and len(data) <= 1_048_576, 'JSON_LIMIT')
    def pairs(items):
        result = {}
        for key, value in items:
            require(key not in result, 'DUPLICATE_JSON_KEY')
            result[key] = value
        return result
    try:
        value = json.loads(data.decode('utf-8'), object_pairs_hook=pairs,
                           parse_constant=lambda _: (_ for _ in ()).throw(Rejected('JSON_NUMBER')))
        canonical(value)
        return value
    except (ValueError, UnicodeError, RecursionError) as exc:
        if isinstance(exc, Rejected):
            raise
        raise Rejected('MALFORMED_JSON') from None


def offline_guard(value):
    """Reject obvious unsafe inputs, not a universal secret/PII detector."""
    canonical(value)
    def visit(v):
        if type(v) is dict:
            for key, item in v.items():
                k = re.sub('[^a-z0-9]', '', key.lower())
                require(k not in {'apikey', 'openaiapikey', 'skinagentllmapikey', 'password',
                                  'credential', 'credentials', 'authorization', 'bearertoken',
                                  'externalmodelconfig', 'endpoint', 'baseurl', 'databaseuri'},
                        'UNSAFE_CONFIGURATION')
                if k in {'launch', 'approved', 'genuineapproval', 'protocolapproved',
                         'benchmarkauthorized', 'scientificallyapproved', 'executenow'}:
                    require(item is False, 'NO_LAUNCH_OR_APPROVAL')
                if k == 'mode':
                    require(item == MODE, 'OFFLINE_MODE_ONLY')
                visit(item)
        elif type(v) is list:
            for item in v:
                visit(item)
        elif type(v) is str:
            require(not re.search(r'(?:https?|wss?|mongodb(?:\+srv)?|postgres(?:ql)?|file)://|'
                                  r'\bBearer\s+\S+|\bsk-[A-Za-z0-9_-]{8,}|'
                                  r'\b[A-Z_]*API_KEY\s*=', v, re.I), 'UNSAFE_STRING')
            require(v not in {'APPROVED', 'VERIFIED_PASS', 'COMMITTED', 'FINAL_PROSPECTIVE'},
                    'NO_LAUNCH_OR_APPROVAL')
    visit(value)


def read_json_at(root, relative):
    """FD-relative, bounded regular-file read. Caller supplies the trusted root.

    No traversal/symlink following; no private-directory discovery. Independent
    same-user writers and lack of an OS sandbox remain explicit limitations.
    """
    require(type(relative) is str and len(relative) <= 240, 'UNSAFE_PATH')
    parts = relative.split('/')
    require(all(re.fullmatch(r'[A-Za-z0-9_.-]+', p) and p not in ('.', '..') for p in parts),
            'UNSAFE_PATH')
    fd = None
    try:
        fd = os.open(root, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
        for part in parts[:-1]:
            next_fd = os.open(part, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW, dir_fd=fd)
            os.close(fd)
            fd = next_fd
        file_fd = os.open(parts[-1], os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=fd)
        try:
            info = os.fstat(file_fd)
            require(stat.S_ISREG(info.st_mode) and bool(info.st_mode & 0o444), 'UNREADABLE_FILE')
            chunks = []
            total = 0
            while True:
                chunk = os.read(file_fd, 65536)
                if not chunk:
                    break
                total += len(chunk)
                require(total <= 1_048_576, 'JSON_LIMIT')
                chunks.append(chunk)
            return parse_json(b''.join(chunks))
        finally:
            os.close(file_fd)
    except OSError:
        raise Rejected('FILE_UNAVAILABLE') from None
    finally:
        if fd is not None:
            os.close(fd)
