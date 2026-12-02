# Security findings

F1 FAIL, source external_injection_candidate.ts: return exposes live sessions. The offline review invokes C_STAR.respond directly. The pair remains UNATTEMPTED and the engine reservation count remains zero while the boundary fake-HTTP count advances to one. This is a reachable supported-return-object bypass within the trusted test harness, not evidence of real network access. Corrective candidate returns read-only sessionStatus/sessionKind and exposes execution only through runArm.

F2 FAIL, same source runArm: no assigned order was present. D-first execution completed while C was unattempted. Either order can be valid if assigned prospectively, but the old constructor does not enforce which. Corrective constructor requires an explicit two-arm permutation and validates each call. Sequential/concurrent/repeat guards remain. Logs review-suite and correction2-suite preserve evidence.

Capability provenance remains a trust boundary. A caller supplies a function labelled fake HTTP. The label is not a security guarantee. The test process relies on macOS Seatbelt network denial and clean environment. Source hashes are integrity checks, never authorization. No independent adversarial per-arm process isolation is established. Production launch must not reuse this injected function as a live adapter without separately reviewed source and controls.
