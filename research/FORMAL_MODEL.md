# Local semantics

Let R be a bounded byte string and P = π(f,m,R) a single valid call in family f under expected model m. P includes identifiers and H(R). T = (tool, resource, arguments). Scope c = (principal, session, intent). S contains store identity b, epoch p, resource values and versions V, invalidated grants X, spent identifiers U, pending proposals and outcome records. The gateway authenticates (b,c,P) as G. The host independently authorizes the exact T at V and p, signing A = (b,c,T or its digest,H(G),V,p,action,nonce,issued,expires). It must receive approved terms from outside the model.

At the serialized writer point define

    D = Verify(G) ∧ Verify(A) ∧ sameStoreAndScope(G,A,b,c)
        ∧ A.evidence = H(G) ∧ T(G) = T(A) ∧ schema(T)
        ∧ issued ≤ now < expires ∧ A.policy = p ∧ A.action ∉ X
        ∧ {action,nonce,scopedIntent} ∩ U = ∅ ∧ V[resource] = A.version.

An eligible transition consumes the identifiers, advances V by one, and produces either a pending proposal with unchanged target value or an applied value. It records an authenticated execution receipt E committing to A, G, c, b, the actual postcondition and its version. All changes share one commit. A failed precondition rejects. Before commit, storage failure rolls back. A lost acknowledgement gives the observer unknown even if the write succeeded.

Define Hist(E,c) by durable authenticated outcome and scope. Define Current(E,c,S') by Hist plus an exact match in a single later read snapshot of version, resource value and any required pending row. Observable O is the fresh connection's application state. Current implies Hist by conjunction. Hist need not imply Current. A second write after successful recovery is a distinguishing trace. Verification attaches to that snapshot only. An observation never certifies future currency. Once the version has advanced, restoring the value cannot restore the claim. An unreadable snapshot yields unknown and remains a failed observation even after a separate successful inquiry.

S1/formal/config.json and check.py specify an explicit-state abstraction. Two distinct one-shot intents, one resource, up to one independent version increment, irreversible epoch invalidation, grant snapshots, acknowledgement loss, recovery and a snapshot claim. Grant validity idealizes authentication, expiry, scope, nonce and exact terms. Effects carry post-versions. Every edge checks freshness, epoch and consumption at use, and every positive observation checks the post-version. A visited set terminates BFS. Weakened systems stop at the first invariant failure. The bounds imply at most three version increments in valid states. Reachability of two effects and recovery rules out reject-all in this model. No scheduler fairness, implementation refinement proof or unbounded check is claimed.
