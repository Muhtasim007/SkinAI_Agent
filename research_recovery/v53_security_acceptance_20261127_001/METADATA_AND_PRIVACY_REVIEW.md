# Metadata and privacy

candidate/src/response_boundary.ts:48-65 traverses bounded supplemental values, rejects authority keys and non-neutral tool/action/call keys, and scans selected strings. Existing offline controls cover nested authorization, session, budget, tool activity, unknown calls, malformed outputs, identity mismatch and missing usage. Opaque data is checked for transient replay and absence from output diagnostics in the suite.

Regex key classification is heuristic and cannot recognize every future synonym or semantic encoding. Review any provider schema change before a canary. The tested injected transport and its owner may see response bodies in memory. This evidence does not certify a real HTTP client or provider logging configuration.
