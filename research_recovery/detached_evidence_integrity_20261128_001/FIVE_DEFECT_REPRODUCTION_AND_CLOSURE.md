# Five retained regression scenarios

The runnable first five tests in RUNNABLE_OFFLINE_TESTS/integrity.test.ts create a valid signed synthetic trace, verify the baseline, serialize it as JSON, apply the isolated mutation, recompute the entire event hash chain and demand rejection. They invoke the actual exported verifySignedEvidence implementation. No provider request is involved.

| Regression | Original pinned source | Corrective source |
|---|---|---|
| Signed offline trace relabelled REAL_PROVIDER_HTTP with matching forged context | Incorrectly accepted | Rejected by signed-mode/domain/origin policy |
| Terminal HTTP status replaced with201 | Incorrectly accepted | Rejected by immutable ACK facts |
| Terminal response ID substituted | Incorrectly accepted | Rejected by immutable VALIDATION facts |
| Terminal usage and corresponding cost both changed | Incorrectly accepted | Rejected by immutable VALIDATION facts |
| Recorded DISPATCH moved after signed permit expiry | Incorrectly accepted | Rejected by dispatch-time authorization validation |

red002 is the authoritative five-defect baseline reproduction, with five failed rejection assertions and process exit1. green001 and final-targeted reject all five. red001 preserved an initial in-memory alias artifact: structuredClone retained a shared usage object across cumulative events, so its terminal mutation also affected VALIDATION. JSON serialization reproduces the independent review's exported-record conditions. The test oracle was unchanged.

Additional controls reject terminal request-ID/capture-binding substitution, terminal byte-count rewriting, usage introduced at BODY, backward wall time, inconsistent elapsed time, fabricated actual billing and an event after terminal. Execution Journal also rejects phase-inappropriate fact changes and any append after terminal. Local attestation accepts the trusted synthetic recorder and rejects a wrong challenge or public key.
