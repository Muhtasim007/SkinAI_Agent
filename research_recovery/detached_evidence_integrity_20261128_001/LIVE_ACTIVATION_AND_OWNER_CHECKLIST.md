# Separately reviewed activation and consolidated decisions

The current public HTTPS send still throws LIVE_DISPATCH_DISABLED. The private #requestOnce helper remains inaccessible externally. executeOnce still blocks LIVE_CANARY and any real transport. No enable flag or manifest override was added.

The precise future change is a new, separately reviewed adapter composition entry that accepts only a protected pre-provisioned accountable execution trust root and recorder identity, verifies the exact accepted source/config/payload and one-request authorization, then invokes the existing one-shot HTTPS implementation through that authorization boundary. It must use a durable attempt store, real HTTP origin only from the trusted client, the same frozen local validation replay, safe terminal attestation and custodian anchoring. It must define signed ACCOUNTABLE_LIVE_AUTHORITY to REAL_PROVIDER_HTTP mapping and test that synthetic/replay evidence cannot enter it. Removing a throw or changing an origin label alone is insufficient. The frozen C*/D runtime remains outside this detached no-tool canary.

| Required decision | Attributable owner record |
|---|---|
| Corrective adapter digest/source acceptance | Name/role, exact digest, decision, date and authenticated record __________ |
| Security acceptance and caller/backend/deadline scope | Security owner and conditions __________ |
| Authentic execution authority trust root | Approved public-key fingerprint and custody/provisioning evidence __________ |
| Trusted recorder and external anchor | Recorder public key, custodian challenge/receipt process and protected key scope __________ |
| Actual API model and returned identity policy | Current authoritative evidence and chosen exact IDs __________ |
| Current pricing and full charge dimensions | Dated official evidence and approved rates __________ |
| Exact request payload | Approved exact byte hash and rights/safety review __________ |
| Input/output limits | Bound/tokenizer evidence and adequate output/reasoning budget __________ |
| Suitable timeout and cooperative semantics | Explicit value, expected latency and stop policy __________ |
| Financial ceiling | Approved USD maximum and reservation rationale __________ |
| One-request authority and expiry | Named authorizer, maximum1, source/config/payload binding, issued/expiry time, signature __________ |

No decision field is completed by this package. Source/security acceptance, human authority and external key custody cannot be replaced by test signatures. PILOT_READY=false, canary_authorized=false and confirmatory_authorized=false. No RQ2/RQ3 independent evaluation is authorized.
