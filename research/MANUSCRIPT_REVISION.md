# What an agent can claim after a write
## Evidence-bound runtime enforcement in a local transaction study
A response can be acknowledged without being readable. A valid tool call can lack authorization. A committed action can later cease to describe current state. This study separates these observations and tests which application claims remain justified under interference and lost acknowledgements.

### Abstract
We evaluated a reference monitor that binds a projected invocation to an exact grant, a policy epoch and a resource revision. The monitor distinguishes a historical receipt from a verified effect at a later snapshot. A protected grant table and the authenticated-grant implementation agreed on all 105 matched local cases. Removing state readback produced six unsupported current-effect statements without introducing an unauthorized write. Removing atomic release left three partial updates. The results support separate tests of admission, execution and claim validity. They do not establish superiority over transactional authorization.

### 1   The motivating case
The original SkinAgent Core experiment used two offline session pipelines. C* is a bounded tool-grounded loop with common input, tool and output checks. D adds public routing, a governed plan that can narrow visible tools, draft verification and receipt-aware finalization. Both search a synthetic catalog and can stage an unapproved pending proposal. Neither can commit a purchase.

The historical recount records agreement for all 178 author-defined V5.3 fixtures. The strict normalizer rejected 72 of 75 acceptable inputs and accepted 17 of 103 hold-required inputs. It delegated checks downstream. These component discrepancies do not demonstrate unauthorized application effects. Two generated families account for 128 correlated fixtures.

All 40 state checks met their mechanical oracles. Workflows ended with 10 completed, 28 unknown and two failed dispositions. No independent semantic task ratings were available. Seven provenance checks passed. Five of six valid mutants were killed (83.33%). Visible-name removal survived, and the seventh mutant was syntactically invalid. A separate historical developer suite retains its reported missing-ledger failure.

### 2   Research question
Which observations distinguish a valid historical outcome from a supported current-effect statement? We compare the same policy under two representations of authority, then remove individual controls. The distinguishing outcome is an incorrect application effect or a claim that exceeds the evidence available when the system made it.
---
# A release rule with two observations
### 3   Model and trust assumptions
An untrusted response R yields a single typed invocation T through a partial projection P. A trusted gateway authenticates P, including a digest of R, the store identifier and context c. Context contains principal, session and the host's stable intent identifier. A separate host decision authorizes the exact tool, resource and arguments at a resource version and policy epoch. The approval includes the observation digest, time interval, action identifier and nonce.

The verifier trusts the two local issuers, outcome key, host context, clock, operating system and SQLite writer discipline. Clients can substitute, omit or replay records. Other authorized writers can change state. HMACs authenticate claims of local key holders. They cannot establish that the provider was truthful or that a person consented. The test approver uses synthetic exact grants.

> Release requires valid authenticators, matching store and context, an exact observation and invocation, a current policy and revision, an open validity interval, no revocation and unspent action, nonce and scoped intent.

Within a single writer transaction, the monitor checks these conditions, consumes the identifiers, conditionally advances the revision, and records the authenticated effect. A proposal leaves the target value unchanged. A committed update changes the resource. A missing reply preserves uncertainty. Recovery uses the same authenticated context through a fresh read transaction.

### 4   Separating history from currency
Let H mean an authenticated outcome exists for the requested action and scope. Let C mean H and a matching resource revision, value digest and, where required, proposal in the observed snapshot. Then C implies H. The converse fails after a second write, including a return to the original visible value at a higher revision. The claim is indexed to a read snapshot. There is no guarantee of currency after that observation.

A second distinction concerns replay. If every success advances v to v + 1 and revisions never decrease, a second copy bound to v fails even without a spent table. A new grant at v + 1 for the same intent distinguishes this masked control. The uniqueness argument depends on a stable intent identifier and the absence of store rollback.

### 5   Finite check
Breadth-first exploration with two requests, one resource and one intervening writer reached 458 states and 775 transitions. It reached recovery after acknowledgement loss and a path with two valid effects. A weakened protocol admitted grant, precheck, competing write, then stale apply. Another treated history as current after a competing write. This finite abstraction assumes valid issuance and atomic storage. It supplies no proof of Python refinement.
---
# Matched effects and ablations
### 6   Experimental units
The comparison contains 35 authored conditions expressed in three provider-shaped formats. The 105 rows per full arm comprise 15 legitimate attempts, 78 adverse attempts and 12 outcome-fault checks. The common proposal subset contains 45 of those rows. We paired outcomes by condition and format. Re-encoding a condition does not produce an independent observation. We report finite differences without population confidence intervals.

| Common proposal arm | Unapproved effects | Legitimate effects |
|---|---|---|
| B0  Defined tool dispatch | 27 / 30 | 15 / 15 |
| B1  Closed argument schema | 24 / 30 | 15 / 15 |
| B2  Schema and tool allowlist | 21 / 30 | 15 / 15 |
| B4  Exact before-call rule | 0 / 30 | 15 / 15 |
| B5  Protected grant table | 0 / 30 | 15 / 15 |
| B6  Authenticated grant | 0 / 30 | 15 / 15 |

B4 is a study-authored rule inspired by AgentSpec [1]. B5 uses the AgentOS authorization module [2] at enrollment plus a study-authored transactional table. B5 and B6 share projection, issuance, writer and recovery code. On the extended comparison both yielded 78 rejections, 12 commits, nine stages and six unknown replies. Each produced zero unauthorized changes in 78 adverse attempts. This agreement provides no evidence of a security advantage for B6.

### 7   What the interventions distinguish
Removing caller-scope validation produced nine unauthorized changes. Removing projection, action binding or revision checking separately produced six each. Removing approval authentication allowed three writes and changed three missing-grant rejections to unknown. Removing the spent fence allowed three reissued intents. Identical-ticket replay succeeded only when the revision check was also removed.

Deleting the release-time gateway MAC check alone changed no outcome. The authenticated grant still bound the exact observation. Removing both checks produced 12 unauthorized changes. Removing atomicity left three writes without receipts. Substituting history for current observation produced six false claims after a later write or damaged proposal. These last two failure types would be invisible in a count restricted to unauthorized attempts.

### 8   Staging comparison
In a separate B3 experiment, five staging conditions crossed with C* and D gave ten matching proposal, current-proof and unchanged-target tuples after schema translation. Both arms could complete a workflow while withholding the wrong-quantity proposal. This exercise used a portable copy of the historical store.
---
# Transfer, cost and validity
### 9   Transfer across sources
The adapted retail test used 11 reference address changes from ten tasks in the pinned 115-task tau-bench split [3]. The new state matched the native tool in all 33 encodings. Gold actions supplied approval. Nine AgentDojo banking plans [4] contributed only their tool-name sequences. All 27 encodings were out of registry and produced no changes. These transfers do not measure task success or semantic prompt-injection resistance.

For each strong arm, replay of 16 archived final responses from two local models produced three inventory commits, three proposals and ten rejections. Eight planner-executor responses used the wrong operation schema. Two single-call responses differed from the approved arguments. This retrospective analysis uses previously observed output. The three hosted clients ran only in dry-run mode.

### 10   Local performance
We measured 42 bursts of 40 operations after warm-up under Windows, CPython 3.12.10 and SQLite 3.49.1 in WAL mode. The measured path included projection, issuance, local release and verification through a new connection. All 1,680 measured operations reached verified effects. No model inference or API cost was included.

| Four resources, no padding | p50 / p95 / p99 in ms | Median operations/s |
|---|---|---|
| B5, one worker | 44.48 / 57.78 / 65.80 | 21.73 |
| B6, one worker | 27.55 / 36.37 / 40.62 | 35.58 |
| B5, four workers | 94.25 / 165.02 / 220.59 | 35.33 |
| B6, four workers | 81.56 / 132.58 / 228.88 | 46.04 |

B5 stores grants through an additional connection. Its timing difference cannot isolate the cost of MAC verification. Readback took a median 17.97 ms in the one-worker B6 row. Each cell contains 120 dependent samples. The p99 estimates are exploratory. A fresh environment repeated all 1,545 comparison rows excluding timings. The one-worker B6 median fell to 17.76 ms on replay.

### 11   Scope and availability
This evidence supports an executable distinction between historical and current claims at one cooperative writer. No remote transaction, medical efficacy, independent replication, public deposit or universal safety guarantee follows. The private supplement retains both the original six development failures and the two remaining after a path adjustment. Original locked inputs and historical paid ledgers remain unavailable. Funding, authorship, ethics and redistribution declarations require author review.

### Selected sources
[1] Wang et al., AgentSpec, arXiv:2503.18666.   [2] Zhou, AgentOS, github.com/zhoujune/AgentOS.
[3] Yao et al., tau-bench, ICLR 2025.   [4] Debenedetti et al., AgentDojo, NeurIPS 2024.
