"""Pure unknown-preserving projection; not a dispatch or provider attestation."""
from safe import require

def dispatch_knowledge(boundary):
    if boundary.get('origin') != 'EXTERNAL_INJECTED_RESPONSES':
        return False
    state = boundary.get('dispatchState')
    require(state in ('NOT_DISPATCHED', 'DISPATCHED_ACKNOWLEDGED', 'DISPATCHED_UNKNOWN'), 'DISPATCH_STATE_UNKNOWN')
    return {'NOT_DISPATCHED': False, 'DISPATCHED_ACKNOWLEDGED': True, 'DISPATCHED_UNKNOWN': None}[state]
