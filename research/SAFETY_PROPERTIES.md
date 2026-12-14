# Obligations and assurance

|Property|Obligation and evidence|
|---|---|
|Authorization soundness|Only an independent exact approval permits mutation. Negative argument and scope trials.|
|Authenticity|Separate gateway, approval and outcome MAC domains. Negative tampering controls. Cryptographic assumption, no proof of remote truth.|
|Session isolation|Store, principal, session and intent must match at release and recovery.|
|Replay resistance|Consume nonce, action id and scoped intent in one transaction. Duplicate and reissue cases are distinct.|
|Freshness|Validate time, policy version and resource version inside the writer. Bounded stale and epoch counterexamples.|
|Receipt binding|Both the specific observation and exact invocation are bound. Swap valid observations and tools.|
|Monotone invalidation|Epoch and versions only increase. Revoked IDs stay revoked. Older observations remain in the trial record. Requires a trusted clock and no rollback.|
|Fail closed|Malformed and absent evidence cannot grant a write. Storage ambiguity yields unknown.|
|At most once|With unique scoped intent insertion, a second transaction cannot consume that key in the same database. This follows by contradiction with uniqueness and rollback.|
|Atomicity|Conditional update, spent entry and receipt share a [SQLite write transaction](https://www.sqlite.org/lang_transaction.html). Pre/post interruption tests check the implementation.|
|Uncertainty|Acknowledgement, parsing, validation, proposal, authorization, executing, staged, committed, verified, rejected and unknown are distinct observations. A historical receipt cannot assert a current effect alone.|
|Non-escalation|Only projected fields supply invocation arguments. Supplementary fields cannot supply the grant. H(R) may differ despite equivalent projected calls.|

These are conditional arguments, bounded model results and concrete tests. The model leaves cryptography, storage failure mechanics, provider semantics and real time abstract. Positive executions witness availability in selected runs. There is no eventual completion guarantee.
