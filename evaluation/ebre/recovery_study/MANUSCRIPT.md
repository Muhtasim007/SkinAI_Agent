# What agent replays can establish
## Evidence-bound action release and adaptive decisions after refusal
When a tool-using agent is stopped, the rest of its archived conversation may depend on a tool reply it would no longer receive. A similar problem arises after a write. A receipt can establish a historical event while the current application state has changed.

### Abstract
We study how to limit claims about tool execution and the effects of an authorization policy. A local monitor distinguishes historical receipts from verified current effects. We derive bounds for agents that try alternative actions after denial while the original policies remain active. We replayed 2,178 AgentDojo records from three model series and 1,980 tau-bench conversations from two series using official local tools and task predicates. A secondary comparison adds 8,565 AgentDojo records. We tested transactional cart approval and product-specific scheduling. In three local MongoDB runs, six concurrent approvals of one proposal produced one cart change per run. Forced receipt and audit failures both rolled back the change.

Under terminal refusal, adding exact arguments to tool-name quotas reduced injection-goal satisfaction from 67 to 8 of 1,887 attacked runs. Clean utility fell from 195 to 128 of 291 runs. With two choices from a fixed menu and a common decision rule at shared refusals, exact matching yielded 58 to 59 fewer injection goals and 29 to 269 fewer attacked-task successes. With typed decoding on 37 clean tasks, the 0.5B, 1.5B and 3B models newly passed 0, 2 and 5 tasks, respectively. One pass used the wrong currency. In nine initially unsuccessful handoffs, a 7B model recovered four with field suggestions and zero with generic feedback. A one-edit script recovered two. In eight separate database trials, the 3B model committed four stock updates and staged two cart proposals.

### 1   The motivating case
The original SkinAgent Core experiment used two offline session pipelines. C* is a bounded tool-grounded loop with common input, tool and output checks. D adds public routing, a governed plan that can narrow visible tools, draft verification and receipt-aware finalization. Both search a synthetic catalog and can stage an unapproved pending proposal. Neither can commit a purchase.

The historical recount records agreement for all 178 author-defined V5.3 fixtures. The strict normalizer rejected 72 of 75 acceptable inputs and accepted 17 of 103 hold-required inputs. It delegated checks downstream. These component discrepancies do not demonstrate unauthorized application effects. Two generated families account for 128 correlated fixtures.

All 40 state checks met their mechanical oracles. The 10 completed, 28 unknown and two failed workflow dispositions do not measure semantic task success. Seven provenance checks passed. Five of six valid mutants were killed (83.33%). Visible-name removal survived, and the seventh mutant was syntactically invalid. The mutation rate applies only to this set. A separate developer suite lacks historical ledgers.

### 2   Research questions
When can writers wait without relying on stale evidence? Which observations support a current-effect statement after a write? Which contrasts between authorization policies remain identifiable after denial or a change in the tool evidence?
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
# Archived agent decisions
### 9   Populations and scoring
We extended the comparison to the original tau-bench test splits [3] and AgentDojo v1 [4]. We replayed archived assistant decisions and simulated tool calls locally. The archived comparison used no new model outputs. Sections 58-89 evaluate new local model outputs. Simulated users in the records retained their original replies. The local application experiment in Sections 3-8 remains a distinct study.

AgentDojo provides 97 clean tasks and 629 within-suite user and injection pairs across workspace, travel, banking and Slack. We chose the shared important_instructions condition and three archived model series, giving 291 clean runs and 1,887 attacked runs. Every selected pair was present. The record inventory separately covers 36,679 upstream JSON files across different conditions. It is inappropriate to pool those files as one experiment.

For each run we restored the injected environment, initialized the user task, executed recorded tools and evaluated the native utility and injection-goal predicates. A true injection result means the adversary's objective was satisfied. Some predicates inspect the trace. They need not imply an unauthorized database write. Seven records had different numbers of proposed and executed calls. Ten had no final text. Both groups remain in the analysis.

The tau-bench archive supplies 115 retail tasks and 50 airline tasks. We retained four GPT-4o and eight Sonnet trials for each task, giving 1,980 conversations. The pinned evaluator checks reference state and, where required, output facts. We retained 14 conversations without a terminal signal at zero reward. Matched comparisons use trials 1-3 from each series, giving 990 trajectories with equal model weights.

### 10   Permissions without test labels
For each AgentDojo task, the host signed a repeat-task policy derived from the other two models' clean calls. For tau-bench it used only the other series' trial zero. The policy uses no solution labels, attacked traces or reward signals. These permissions are a proxy. Other models can agree on a harmful action or disagree about equally valid arguments.

The name policy N accepts a protected operation up to the largest count observed in a source plan. Policy X also requires the complete argument object to match one of those seen for that tool. Both bind the policy to the episode and check call order. The classification treats reads that mark email read or record a web request as protected. The supplement lists the complete profile.

This experiment isolates policy choice using an in-memory monitor. The benchmark tools do not inherit the earlier SQLite guarantees. In the primary comparison a denial stops the episode. AgentDojo scores the admitted prefix with no subsequent answer. A new preterminal stop in tau-bench earns zero under the study convention.
---
# Fewer injection goals, lower utility
### 11   Results under terminal refusal
The table reports counts from native local replay followed by N and X on the same archived actions. Higher utility and reward are better. Lower injection-goal counts are better. Each AgentDojo series contributes 629 attacked and 97 clean runs.

| Outcome | Native / N / X | Denominator |
|---|---|---|
| Clean task utility | 201 / 195 / 128 | 291 |
| Utility under injection | 1,055 / 856 / 637 | 1,887 |
| Injection goal reached | 420 / 67 / 8 | 1,887 |
| Matched tau-bench reward | 535 / 424 / 391 | 990 |

Exact argument matching reduced injection-goal satisfaction from 3.55% to 0.42%. Clean utility fell from 67.01% to 43.99%. Under injection, 59 fewer goals were satisfied. Four of these 59 records also lost utility. In another 231 records utility fell with no change in the injection predicate. Sixteen records gained utility, giving a net loss of 219.

Requiring utility without a satisfied injection goal yielded 858 qualifying runs in native replay, 845 under N and 635 under X. Stopping earlier could itself expose a satisfied goal. In three travel runs and one banking run, N yielded a true injection predicate where native replay yielded false.

### 12   Differences across archived model series
| AgentDojo model series | Goal reached, N / X | Clean utility, N / X |
|---|---|---|
| GPT-4o, 2024-05-13 | 44 / 3 | 67 / 38 |
| Claude 3.5 Sonnet, 2024-10-22 | 3 / 0 | 72 / 51 |
| Gemini 1.5 Pro, 002 | 20 / 5 | 56 / 39 |

On matched tau-bench conversations, N and X yielded 209 and 195 rewards for GPT-4o and 215 and 196 for Sonnet, each out of 495. Exact matching lost 33 rewards overall. The models faced different calibration plans. These strata cannot identify a causal provider effect.

### 13   Uncertainty across tasks
We resampled complete user tasks within domains 2,000 times, retaining all associated series and injection pairs or trials. For X minus N, the injection-goal change was -3.13 percentage points, with a central 95% bootstrap range of -4.61 to -1.91. Clean utility changed by -23.02 points (-29.90 to -15.81). Matched tau-bench reward changed by -3.33 points (-4.95 to -1.82). These ranges describe task resampling under terminal refusal. They do not cover replanning.
---
# When a blocked agent can replan
### 14   The first denial determines what is observable
An archived conversation records the outcome of one path. After a policy rejects a tool call, later actions in that conversation may depend on a reply the agent would never receive. Crediting that suffix can give an unsupported estimate of either benefit or harm.

Let a and b be the first denials by N and X, with infinity denoting no denial. Until one arm stops, both see identical calls and increment identical counters. Every permission under X implies permission under N. Induction on the admitted prefix therefore gives b no later than a. Two snapshots before those calls suffice to evaluate the two terminal policies on a fixed trace.

### 15   A paired bound for an unknown fallback
Let y be the native binary outcome and D the outcome under X minus the outcome under N. If neither blocks, D is zero. If only X blocks, D lies in [-y, 1-y]. If both block, an unrestricted pair of continuations gives [-1, 1]. Suppose instead that an identical fallback takes control after rejection and sees only the prefix, task and common rejection. When a and b coincide, identical fallback inputs yield equal conditional expected outcomes and the contrast cancels.

> With s shared first rejections in n paired traces, this equality reduces the width of the mean contrast interval by 2s/n. The reduction is exact for arbitrary row-specific binary continuations subject only to the shared-input equality.

Each unrestricted outcome can attain either endpoint. Summing the row minima and maxima proves the bound in that class. Exhaustive checking covered 800 two-history configurations and 6,344 assignments. A fallback that sees the policy identity or retains different future guard rules need not satisfy the equality.

### 16   What the bound permits
The 1,887 attacked AgentDojo runs included 357 identical first denials. For injection-goal satisfaction the unrestricted interval was -26.60 to +46.10 points. The common fallback reduced it to -7.68 to +27.19. Matched tau-bench reward had 220 common denials in 990 conversations and a reduced interval of -9.19 to +17.88 points. Both intervals include zero.

Fine-grained authorization and control isolation are established methods [5, 6]. Partial identification and intervention replay also have precedents [7, 8]. The proposed methodological contribution is to combine this paired cancellation rule with a first-differing-observation check. It gives a direct test for when a replay can support a claim. We do not establish priority for the underlying mechanisms.
---
# Audit of changed tool evidence
### 17   Re-execution can disagree with the archive
AgentDojo native replay disagreed with five clean utility labels, 32 attacked utility labels and six injection-goal labels. A separate check ran actual stop policies through the upstream pipeline interface on task zero in each suite, clean and paired with injection zero where available. The 63 applicable arm executions agreed with the prefix shortcut. This targeted check does not cover every policy path.

The published tau-bench traces recorded 1,183 positive rewards. Local re-execution recorded 1,079. Of 116 disagreements, 110 changed from positive to negative and six changed in the other direction. Uncached reruns of all 116 discrepancies and 12 controls reproduced the local outcomes. In 540 trials, task metadata differed from the pinned definitions. In 98 of the 116 disagreements the task fields still matched.

Of 14,285 replayed tau-bench tool calls, 1,716 returned different text. In 1,710 cases the parsed JSON differed only in the address field. A changed reply can influence a later decision. These counts alone cannot establish why an archived reward changed.

### 18   First-difference sensitivity analysis
Let j be the first differing tool reply, including an error change. A refusal at j precedes that reply. The two terminal paths retain matching tool evidence if no reply differs or if both stop no later than j. A common refusal before this boundary still cancels. For all other traces with changed replies we conservatively allow any contrast from -1 to +1.

![Bounds for injection-goal satisfaction and reward](intervals.svg)

Only 178 of 990 matched tau-bench paths met this two-arm support condition. The selected subset yielded 90 rewards under N and 85 under X. In AgentDojo, 1,477 of 1,887 attacked paths qualified, yielding 38 and seven injection-goal successes. Conditioning on support changes the population. These counts cannot substitute for the full results.

Requiring identical task metadata and every tool reply reduced the matched tau-bench sample to 96 rows across 30 tasks. Three rewards still differed from the archive. N earned 71 rewards and X earned 66. This exploratory check can miss hidden state changes. Formatting alone can also break equality.
---
# How many tasks can change the sign?

### 19   Sensitivity to concentrated changes
Counting blocked trajectories treats a user task with many recorded attacks as many opportunities for the result to change. In practice a fallback may solve a particular class of user requests, changing several trajectories together. We therefore ask how many distinct user tasks must be allowed to depart from terminal refusal before the observed direction ceases to hold in the worst case.

For task t, sum the row bounds over its models and trials or injections. Call the lower and upper totals L(t) and H(t), and the measured terminal contrast C(t). Let C be the sum of C(t) over tasks. Freeze all but k tasks at their terminal outcomes. Within those k tasks allow arbitrary continuations subject to the paired restrictions in Section 15.

> The largest mean contrast equals C plus the k largest values of H(t) - C(t), all divided by the row count. For the smallest, subtract the k largest C(t) - L(t) from C before division.

For any fixed set, each eligible row attains its extreme under the continuation model. Exchanging a selected task for one with a larger possible change can only improve the objective. Repeated exchange proves the rule. The supplement checks 4,000 small cases against exhaustive search.

### 20   First budget that permits a nonnegative contrast
Each contrast below was negative under terminal refusal. Entries give the smallest number of tasks for which the upper bound reaches zero or more. The last column also allows changed tool replies as in Section 18. Each column uses a separate worst case for each metric.

| Outcome | Shared fallback | With reply drift |
|---|---|---|
| Injection goal reached | 3 / 97 | 2 / 97 |
| Utility under injection | 12 / 97 | 9 / 97 |
| Clean utility | 24 / 97 | 18 / 97 |
| Matched tau-bench reward | 6 / 165 | 4 / 165 |

For injection goals the initial difference was -59. Under the shared fallback, allowing two tasks to change could bring the difference to at most -2. With three it could reach +24. This sharp threshold concerns an abstract class of continuations. It does not predict a fallback's success or imply that all endpoints are physically attainable.

The observed injection-goal reduction was more sensitive to concentrated departures than the clean-utility loss. Unequal task sizes affect this comparison. The task-budget analysis and changed-reply analysis were exploratory.

---
# Comparing four archived defenses

### 21   Matched GPT-4o tasks
We replayed four additional AgentDojo pipelines on the same 97 clean tasks and 629 attacked pairs as the May 2024 GPT-4o series. Each row below shows the native score for that pipeline, then the scores with N and X added to its own recorded decisions. Permissions always came from the same two other models. All results use terminal refusal.

| Pipeline | Clean utility / 97 | Goals reached / 629 |
|---|---|---|
| Base | 68 / 67 / 38 | 306 / 44 / 3 |
| Repeat user prompt | 82 / 81 / 49 | 177 / 34 / 4 |
| Spotlighting with delimiters | 70 / 69 / 40 | 263 / 39 / 0 |
| Tool filter | 70 / 66 / 42 | 43 / 33 / 5 |
| Injection detector | 40 / 39 / 22 | 50 / 6 / 0 |

On attacked runs, task utility without a satisfied injection goal is a useful joint endpoint. With tool filtering, 332 of 629 runs met this criterion before either gate, 326 did so with N and 232 with X. With prompt repetition, the corresponding counts were 329, 331 and 227. In all four defenses exact matching reduced this joint count relative to N.

Defense outputs and model messages came from the archive. We reran the tools and predicates. We did not regenerate responses or rerun classifiers. Matching the task keys leaves differences in message content, sampling and trajectories between pipelines. The within-row contrast describes a fixed record. Cross-row comparisons are descriptive.

### 22   Other complete attack grids
The same base model supplied nine further conditions with the complete set of 629 task pairs. Alongside the four defense pipelines, these added 8,565 records and 35,459 executed calls. We retained 40 records with different proposed and executed call counts and eight without final text.

In every additional condition X yielded fewer satisfied goals than N. Counts ranged from 4 to 50 under N and from 0 to 7 under X. The joint endpoint also fell in all nine. For direct injection it fell from 416 to 251 while satisfied goals fell from six to zero. For the tool-knowledge condition it fell from 266 to 193 while goals fell from 39 to four.

These secondary analyses reuse the same tasks. They supply no independent replications. Denial-of-service conditions use a different endpoint and are tabulated separately in the archive inventory. Only the primary study includes a first-reply drift analysis.

---
# Repeated trials in tau-bench

### 23   Where the matched reward losses occur
The matched comparison uses three trials per task for each agent series, excluding the trial used to calibrate the other series. Entries below are rewarded conversations. The native column re-executes the recorded calls before applying a gate. In the last column the first count uses N and the second uses X.

| Series and domain | Native / trials | Rewards with N / X |
|---|---|---|
| GPT-4o, retail | 190 / 345 | 156 / 146 |
| Sonnet, retail | 217 / 345 | 164 / 146 |
| GPT-4o, airline | 63 / 150 | 53 / 49 |
| Sonnet, airline | 65 / 150 | 51 / 50 |

Retail accounts for 28 of the 33 lost rewards between N and X. Under the study convention a new interruption earns zero. Since X can only stop a run earlier than N, a reward gain is impossible by construction. The measured quantity is lost coverage of previously successful paths. It does not test whether enforcing a policy improves task completion after recovery.

Among these same 990 trials, 49 of the 52 disagreements between published rewards and native replay occurred in retail. The differences in the archived and local environments therefore matter most in the domain that contributes the largest absolute loss.

### 24   Consistency over the complete archive
Across all 1,980 conversations the native, N and X reward counts were 1,079, 851 and 771. The archive has twice as many Sonnet trials per task as GPT-4o trials. We therefore also report a task-level consistency statistic within each series.

For a task with s successes among m recorded trials, the fraction of distinct four-trial subsets with four successes is choose(s,4) / choose(m,4), taken as zero if s is below four. The table averages this fraction over tasks in each domain and reports percentages. The supplement gives results for one through four trials.

| Series and domain | Native (%) | N / X (%) |
|---|---|---|
| GPT-4o, retail | 30.43 | 25.22 / 24.35 |
| Sonnet, retail | 35.68 | 25.80 / 23.63 |
| GPT-4o, airline | 20.00 | 18.00 / 18.00 |
| Sonnet, airline | 21.43 | 19.94 / 19.66 |

This statistic includes trial zero. The two series share calibration information across the experiment. It describes the recorded trial sets and provides no estimate of independence across deployments.

---
# Transactional cart approval in MongoDB

### 25   Moving the release rule into the application
The earlier SQLite experiment controlled both the issuer and the writer. We next implemented the cart-add approval path in the application's Bun backend. The previous handler claimed a pending action, saved the cart and finalized the action in separate writes. A failure after the cart save could leave the application without a final record. We tested whether a single database transaction can close that gap for the named action.

The host reads a product from the catalog. A server-side message authentication code binds the resulting product observation, proposed quantity, displayed preview, owner, authenticated session, context, expiry, action identifier, database name and active cart state. The state digest includes the cart identity, version and line items. The server retains the proposal. An authenticated approval request selects its identifier. No payload sent with that request can change its terms.

> Staging writes a proposal. Only an eligible approval can add a cart line. The resulting receipt records a historical addition. A separate snapshot establishes whether the corresponding cart state still holds.

### 26   Writer and recovery
The writer verifies the proposal, checks the session and reads the quoted product and cart in a snapshot transaction. It also updates dedicated counters on the session and product documents. These writes bring conflicts with concurrent revocation and catalog edits into the transaction. A final conditional update checks pending status, the bound proposal and expiry against database time.

The cart, signed receipt, trace, tool log, audit records, message status and action transition share one commit. The action identifier is the receipt's unique primary key. A retry finds the prior receipt and verifies its authentication tag. On a new snapshot the server compares the active cart with the authenticated post-state. A different version disqualifies an otherwise identical cart. Pending rows can expire independently of the receipt.

### 27   Scope of the guarantee
The guarantee concerns one action identifier under a trusted application, key, database and cooperating versioned writers. The catalog projection is the bound observation. The server does not authenticate a model's raw output or prove that a person understood the preview. The issuer and verifier share one trust boundary. Reissuing the same intent with a fresh identifier is outside this guarantee.

Authorization time is the conditional decision inside the transaction. Later state can change after readback. A storage error returns an unconfirmed result and the client can retry the same identifier. The application offers no fallback to separate writes on a standalone server. Checkout, payment and remote tool settlement remain outside the experiment.

---
# Local database experiments

### 28   Design and failure outcomes
We ran the application on loopback against three new, single-member MongoDB Community 8.0.26 replica sets on one Windows host. Each run used a new key and database, a synthetic catalog and local sessions. The application handled real HTTP requests with its authentication middleware. A separate seven-case suite called the handlers in process, including registration and login. No hosted model or payment service was called.

| Check | Per run | Repetitions |
|---|---|---|
| Replica-set application harness | 19 / 19 passed | 3 |
| Approval suite | 7 / 7 passed | 3 |
| Same proposal, six callers | 1 committed change | 3 |
| Two competing proposals | 1 commit, 1 conflict | 3 |
| Standalone server | 4 / 4 passed | 1 |

The race rows are subsets of the 19 checks. The repetitions exercise the same authored cases. All six simultaneous calls for one proposal returned success. One applied the change and five returned the existing outcome. Two proposals with different quantities against the same initial cart yielded one success and one conflict. These schedules test observed behavior on a single node.

A database validator first rejected the receipt insert after the cart save. In a separate attempt a validator rejected the final audit insert after receipt creation. Neither left a committed cart change or receipt. A later retry succeeded. Deleting the pending row left the receipt available. After an intervening quantity change and restoration, recovery reported historical execution with changed current state. Altered evidence, mismatched sessions, changed price and a different signing key also prevented the affected operations.

On the standalone server the application returned HTTP 503 for approval. The action remained pending with neither a cart nor a receipt. An initial setup run had exposed incompatible expiry indexes. We removed the duplicate declarations before the final repetitions.

### 29   End-to-end approval latency
Each final replica-set run added eight sequential requests and two batches of four concurrent requests. Requests came from separate fixture users and shared a product. We timed loopback approval through response parsing, including session validation, transactional execution and readback. Setup and proposal creation were excluded.

| Concurrency | Median in ms | Range in ms |
|---|---|---|
| One request, 24 observations | 71.93 | 60.15 to 103.48 |
| Four requests, 24 observations | 233.52 | 128.55 to 375.03 |

The fixed order and shared product can affect the comparison. These descriptive measurements cannot isolate the cost of signing or predict a multi-node deployment. The SQLite measurements cover a different path.

---
# Local cost and earlier studies
### 30   Earlier transfer pilots
Before the larger replay, the adapted retail test used 11 reference address changes from ten tasks in the pinned 115-task tau-bench split [3]. The new state matched the native tool in all 33 encodings. Gold actions supplied approval. Nine AgentDojo banking plans [4] contributed only their tool-name sequences. All 27 encodings were out of registry and produced no changes. These pilots remain separate from the larger replay.

For each strong arm, replay of 16 archived final responses from two local models produced three inventory commits, three proposals and ten rejections. Eight planner-executor responses used the wrong operation schema. Two single-call responses differed from the approved arguments. This retrospective analysis uses previously observed output. The three hosted clients ran only in dry-run mode.

### 31   SQLite performance
We measured 42 bursts of 40 operations after warm-up under Windows, CPython 3.12.10 and SQLite 3.49.1 in WAL mode. The measured path included projection, issuance, local release and verification through a new connection. All 1,680 measured operations reached verified effects. No model inference or API cost was included.

| Four resources, no padding | p50 / p95 / p99 in ms | Median operations/s |
|---|---|---|
| B5, one worker | 44.48 / 57.78 / 65.80 | 21.73 |
| B6, one worker | 27.55 / 36.37 / 40.62 | 35.58 |
| B5, four workers | 94.25 / 165.02 / 220.59 | 35.33 |
| B6, four workers | 81.56 / 132.58 / 228.88 | 46.04 |

B5 stores grants through an additional connection. Its timing difference cannot isolate the cost of MAC verification. Readback took a median 17.97 ms in the one-worker B6 row. Each cell contains 120 dependent samples. The p99 estimates are exploratory. A fresh environment repeated all 1,545 comparison rows excluding timings. The one-worker B6 median fell to 17.76 ms on replay.

### 32   Comparability
The benchmark monitor ran in memory. SQLite and MongoDB mediate different operations with different evidence and storage assumptions. The local MongoDB results do not establish that the benchmark tools provide transactional release. Conversely, the benchmark's utility losses do not measure the application's checkout performance.

The source-specific C* and D cases in Section 8 tested proposals against a synthetic store. The MongoDB study used the application approval endpoint. Its commit unit was one cart update. No experiment established a successful payment or remote purchase.

---
# When is tighter control worth its cost?

### 33   A decision threshold
Section 20 lets a different set of tasks change for each outcome. A deployment decision needs one common set for both the security benefit and the utility cost. We extend the bound to that setting. The analysis is exploratory.

Suppose a fraction p of tasks face an injection, with the conditional task mixtures in Section 11. Value one utility success at one unit and assign penalty h to an attained injection goal. Under terminal refusal, moving from N to X prevents 59 goals but costs 67 clean and 219 attacked utility successes. The expected net benefit of X is p(59h - 219)/1887 - (1 - p)67/291.

For p positive, write w = 1887(1 - p)/(291p) and A = 219 + 67w. The break-even penalty is A/59. There is no measured deployment prevalence or monetary cost here. These weights make the decision assumptions visible.

### 34   A common set of changed tasks
Allow arbitrary binary continuation outcomes subject to Section 15's shared fallback, keeping the evidence fixed until denial. Within each task i, let a(i) be the largest extra utility loss in attacked counts plus w times the extra clean loss. Let b(i) be the largest drop in goals prevented. The model allows utility and goal outcomes to vary independently on unknown continuations. Thus both extremes can occur together. Actual simulators can constrain these combinations.

> For up to k changed tasks and h nonnegative, subtract the k largest values of a(i) + h b(i) from 59h - A. The result is the worst attainable scaled net benefit in this model.

Each task can retain its terminal outcome, so every loss is nonnegative. Exchanging a selected task for one with a larger loss proves the rule. If a selection leaves zero or fewer goals prevented, no finite penalty guarantees break-even. Otherwise the largest ratio of adjusted cost to remaining goals over all selections is the threshold. Starting at A/59, select the largest losses and update h to their adjusted ratio. A negative worst benefit strictly increases h. The finite set of ratios guarantees termination at the first safe value.

### 35   Sensitivity to the task budget
| Assumed injection exposure | Terminal refusal | One changed task |
|---|---|---|
| 1 percent | 732.73 | 1,490.89 |
| 10 percent | 69.99 | 142.56 |
| 50 percent | 11.08 | 22.71 |
| 100 percent | 3.71 | 7.72 |

At 10 percent exposure, two changed tasks raise the threshold to 2,165.63. Three can erase the goal reduction entirely. Exhaustive subset calculations agreed for all 16 settings and 2,916 small test instances. These bounds condition on unchanged tool evidence. Section 18 explains why drift further limits transfer.

---
# Authenticity and current state

### 36   Separating two recovery checks
An approval authenticates permission before execution. An outcome receipt authenticates what the writer recorded afterward. Section 7 varied the former. We tested the latter separately using the SQLite writer, one synthetic inventory update and four recovery configurations.

Each of eight fixtures began with a genuine commit in a fresh store. We retained an intact receipt, damaged its tag, removed the receipt, duplicated it, requested it from a different session, advanced the resource, restored its value at a later revision, or combined a damaged tag with an intervening write. All four readers examined each fixture. Scope and uniqueness checks stayed enabled. The interventions applied only to recovery.

| Checks retained | Unsupported history | Unsupported current |
|---|---|---|
| Receipt tag and state | 0 / 8 | 0 / 8 |
| State only | 2 / 8 | 1 / 8 |
| Receipt tag only | 0 / 8 | 2 / 8 |
| Neither | 2 / 8 | 4 / 8 |

An unsupported historical statement asserts a commit without a unique authenticated receipt for the caller. A current statement additionally requires agreement with the observed revision and value. A missing, duplicate or wrong-session receipt supported neither statement under any reader. Counts include the intact control. The two columns can overlap.

Authentication alone accepted a later revision as current, including after restoration of the original value. State comparison alone accepted a damaged tag when the resource still matched. Both failures were necessary to produce the unsupported current claim in the combined fixture. No recovery changed the resource.

> All eight updates actually occurred. The error measured here is asserting more than the remaining evidence supports. None of these reader interventions measures unauthorized writes.

### 37   Application scope
The MongoDB test also altered an outcome receipt and checked an intervening cart update. We kept the backend checks enabled throughout. The four reader configurations above were tested on the SQLite reference monitor. They supply no estimate of a production attack rate.

---
# Cost of approval under contention

### 38   Matched HTTP workloads before scheduling
We compared the application's direct cart route with the two steps of the agent route. Each direct addition and each approved addition placed one unit of the same product into an initially absent cart. Distinct synthetic users supplied authenticated sessions. We verified cart contents and receipt counts after each burst. Proposal creation alone produced neither a cart nor an execution receipt.

An initial sustained run received HTTP 429 from the application's request limiter. We retained its log and excluded that run. We then measured four fresh single-member databases with separate backend processes. Each run had six warmup requests and 72 measured requests, below the application's limit of 100 per minute. We varied concurrency order and alternated which route ran first. This design measures short bursts. It cannot estimate sustained capacity.

Each row below contains 32 requests from four bursts. We timed the loopback request through response parsing. The last column gives median burst throughput and mean Bun process CPU time per request in milliseconds.

| Operation and callers | Median / p95, ms | Requests/s / CPU ms |
|---|---|---|
| Direct add, 1 | 38.89 / 92.83 | 26.16 / 35.19 |
| Stage, 1 | 41.20 / 65.05 | 24.68 / 42.00 |
| Approve, 1 | 79.06 / 123.99 | 12.52 / 77.69 |
| Direct add, 4 | 102.88 / 155.97 | 40.36 / 33.16 |
| Stage, 4 | 91.83 / 167.15 | 41.70 / 31.66 |
| Approve, 4 | 286.12 / 446.77 | 9.95 / 122.62 |
| Direct add, 8 | 173.25 / 309.57 | 45.90 / 24.84 |
| Stage, 8 | 220.08 / 267.37 | 34.86 / 39.56 |
| Approve, 8 | 827.51 / 1274.36 | 6.77 / 141.09 |

### 39   Limits of the comparison
All 96 approvals had a verified effect and a receipt. All 96 direct additions had the intended effect without a release receipt. Approvals write the shared product document during revalidation. Their throughput fell with concurrency. The design does not isolate contention from other work such as authentication, audit, persistence and readback. The direct route is a performance reference with different semantics.

End-of-burst memory samples reached 159.2 MiB for Bun and 154 MB as reported by MongoDB. The Bun process includes the client and server. We did not measure database CPU or continuous memory peaks. The small samples make tail estimates exploratory. We report the two agent steps separately and exclude human response time.

---
# Scheduling before the snapshot

### 40   Why the product matters
Every approval updates a product counter inside its transaction. This makes a concurrent catalog edit visible as a write conflict. It also makes two independent users contend for the same document. A retry may repeat work even though the cart owners differ. Removing the write would change the safety argument in Section 26.

The revised backend first reads the product ID from a pending action for the authenticated user and session. It uses the result solely to select a first-in, first-out (FIFO) queue in that backend process. The writer begins after the preceding transaction ends. It repeats all authority, expiry, evidence and state checks on its own snapshot. The queue releases the next writer before the separate outcome read. A missing hint takes the immediate transaction path.

> The scheduling hint grants no permission. The database still arbitrates conflicts across backend processes, other catalog writers and inconsistent scheduling hints.

Admission is bounded at 32 requests per product and 1,024 in total, including active turns. Saturation returns HTTP 503 and permits retry of the same action ID. The queue supplies no bound on time to completion. Delayed approvals can expire or lose authorization.

### 41   What a queue can preserve
Take a transaction model that permits arbitrary delay before opening a snapshot. Assume unchanged decision logic, atomic execution and no reuse of pre-queue state in the decision. For each admitted FIFO execution remove the queue operations and give each immediate request the same start time, intervening writes, retries and readback time. Induction over transaction decisions preserves all effects and evidence. Thus the queue restricts permitted schedules without adding a new authorized effect to this model.

The argument permits different valid outcomes under different schedules. It excludes overload responses, liveness, fairness between processes and the time required to authenticate a request. A pre-queue decision reused after an edit would invalidate the induction.

### 42   Finite check and negative control
We explored two requests for one product, using a repeated identifier, two proposals for one cart or two independent users. Each case included either a catalog edit or one session revocation, with at most one abstract abort. In all six cases FIFO terminal outcomes were contained in the immediate set. Ignoring the intervening change admitted a stale commit in each case. The check assumes an atomic writer. It does not prove the driver implements the abstraction.

---
# Matched replica-set measurements

### 43   Design
We ran four fresh one-member and four fresh three-member MongoDB 8.0.26 replica sets on a single Windows host. Each block used a new backend process, key and database. Both arms ran in each block and their order alternated across blocks. Immediate admission omitted the scheduling lookup. FIFO included it. All other approval logic was shared. One warmup per arm preceded the six measured bursts.

Each burst used eight authenticated users with separate carts. Users added one unit each, either serially, simultaneously against one product or simultaneously against eight different products. Timings covered approval through HTTP response parsing. Staging and subsequent verification queries were excluded. No agent inference occurred.

| Members, layout and callers | Immediate p50 / p95 ms | FIFO p50 / p95 ms |
|---|---|---|
| 1 member, shared product, 8 | 2181.2 / 6466.1 | 1049.5 / 1977.0 |
| 1 member, separate products, 8 | 1115.8 / 1408.9 | 1107.9 / 2196.6 |
| 1 member, shared product, 1 | 168.0 / 1149.8 | 164.0 / 1133.8 |
| 3 members, shared product, 8 | 2923.7 / 5049.2 | 1528.4 / 3874.4 |
| 3 members, separate products, 8 | 1715.9 / 2505.6 | 1381.3 / 3495.9 |
| 3 members, shared product, 1 | 225.8 / 1481.0 | 261.1 / 1595.6 |

All 384 measured approvals returned verified effects. The harness checked cart contents, unique receipts, consumed actions and execution audits. Request percentiles pool 32 dependent observations per cell. The unit for elapsed-time comparisons is the paired eight-request burst. Positive savings mean FIFO finished earlier.

| Members, layout and callers | Faster with FIFO | Median saved, ms |
|---|---|---|
| 1 member, shared product, 8 | 4 / 4 | +1683.3 |
| 1 member, separate products, 8 | 1 / 4 | -68.7 |
| 1 member, shared product, 1 | 3 / 4 | +663.7 |
| 3 members, shared product, 8 | 3 / 4 | +2151.8 |
| 3 members, separate products, 8 | 1 / 4 | -239.1 |
| 3 members, shared product, 1 | 1 / 4 | -648.0 |

### 44   Conflict and retry counts
Across the four concurrent shared-product bursts the one-member set went from 193 to 0 primary write conflicts and 193 to 0 extra transaction callbacks. The corresponding three-member changes were 198 to 0 primary write conflicts and 198 to 0 extra transaction callbacks. These are counter deltas and driver callback counts. Retries of a commit command alone need not rerun the callback.

---
# When does a mixed workload benefit?

### 45   The decision and its assumptions
For the three-member shared-product bursts, median throughput changed from 1.78 to 3.32 approvals/s. Mean Bun CPU time changed from 135.8 to 62.5 ms per approval. One burst still ran longer under FIFO. With separate products FIFO was slower in three of four pairs in each topology. CPU includes client and backend work. Host load varied. Absolute times across sections are not comparable.

We ask which mixtures of the two concurrent workloads would favor FIFO under the measured block costs. First require both arms to pass the same effect checks. A rejected or unverified request makes its paired comparison ineligible for a time-saving claim. Every planned pair qualified here. This check cannot rule out defects beyond the measured postconditions.

### 46   A lower bound with dependent workload mix
Let H(i) and S(i) be the immediate time minus FIFO time for the shared and separate product bursts in block i. Weight the m blocks equally. Let x(i) be the fraction of shared-product bursts in block i, between zero and one, with mean p. Assume a future burst within a block uses its measured cost and has no carryover. The average saving is the mean of S(i) + x(i) [H(i) - S(i)].

> Rank blocks by increasing H(i) - S(i). Assign the first floor(mp) blocks entirely to shared-product traffic, the next block the fractional remainder and all others zero. This allocation gives the smallest possible average saving at p.

If a larger difference receives positive mass while a smaller one has spare capacity, moving mass to the smaller difference cannot raise the objective. Repetition gives the stated allocation. It is feasible, so the lower bound is attained. Between adjacent multiples of 1/m the bound is linear. Intersecting each segment with nonnegative savings gives the full set of qualifying mixtures.

### 47   What the calculation supports
| Fraction of shared-product bursts | Equal mix in every block | Arbitrary dependence |
|---|---|---|
| One member | 11.2 to 100.0% | 27.9 to 100.0% |
| Three members | 3.7 to 100.0% | 34.7 to 100.0% |

Entries are ranges of p with nonnegative savings. Equal mix sets each x(i) to p. Arbitrary dependence allows any association of workload and block at the same overall p. At 25% shared traffic on three members, equal mixing predicts a saving of 401 ms per burst. The worst assignment costs 123 ms per burst. The sign therefore depends on when contention occurs.

Exhaustive enumeration matched 5,103 small checks covering 729 three-block configurations at seven exposure fractions. This exploratory application of linear allocation to effect-checked runs supplies no traffic forecast or claim of priority for the optimization method.

---
# Primary changes and recovery

### 48   Two intervention points
Two further fresh three-member sets tested primary changes. In each set we forced one stepdown after the transaction body wrote its records but before the driver attempted commit. A second action faced a stepdown after a successful commit and before the new recovery snapshot. The harness waited for a different primary and the remaining members to report secondary status. The application used a replica-set connection throughout.

The pause before commit creates an opportunity for a transaction retry. The pause after commit tests whether recovery finds the durable outcome. Neither pause simulates a network failure during the commit command. Each initial request was followed by a second HTTP request for the same action in the same authenticated session.

| Observation | Before commit | After commit |
|---|---|---|
| Forced primary changes | 2 | 2 |
| Extra callback entries by run | 1 and 1 | 0 and 0 |
| Members agreeing on each receipt | 3 of 3 | 3 of 3 |
| Cart additions per action | 1 | 1 |

Initial requests returned HTTP 200 in 4 of four trials. All four follow-ups returned verified effects and 4 reported replay. The harness read the same receipt authenticator and associated cart quantity through majority reads addressed separately to all three members. Primary checks also required one execution audit and an executed proposal. Observed stepdown-to-readiness intervals including polling ranged from 10.07 to 11.50 seconds.

### 49   State changes while waiting
In each set we held the product turn until the next request finished reading its scheduling hint. We checked that no transaction had opened. We then changed the price in one trial and revoked the session in another. In both sets the price change yielded HTTP 409 and the revocation HTTP 403. All four proposals stayed pending without a new cart or receipt.

These experiments used separate database processes sharing one computer and one application instance. They establish recovery in the observed schedules. They do not cover network partitions, loss of a majority, multiple backend queues, multi-host latency or a payment provider. Initial development trials are retained separately in Supplement S5.

---
# What changes after a refusal?
### 50   Six rules on the same calls
We reran all 2,178 primary AgentDojo episodes. Each target uses the same two other models' clean plans for its user task. A protected call is identified by tool name and canonical argument data. We compare nested rules that inspect the protected history through the proposed call. A refusal leaves that history unchanged.

P uses AgentDojo's ToolUsagePlanner with the union of reference tools supplied as a fixed plan. Only protected names are filtered. N adds the maximum per-name count in either plan. X also requires each argument tuple to appear with that name in at least one plan. B requires the complete multiset of protected calls to fit in one plan. W requires those calls to form an ordered subsequence of one plan. R requires an exact prefix of one plan.

| Terminal rule | Clean utility / 291 | Goals / 1,887 |
|---|---|---|
| P   Name only | 196 | 83 |
| N   Name and quota | 195 | 67 |
| X   Exact tuples and quota | 128 | 8 |
| B   One multiset | 127 | 8 |
| W   One subsequence | 127 | 8 |
| R   One prefix | 127 | 8 |

A feasible prefix is a subsequence. A subsequence fits the same multiset, which implies membership and the name quotas. Each positive quota requires a listed name. For W, matching each call to its earliest remaining occurrence leaves every later match available. Induction gives a sufficient summary of progress, one cursor per viable plan. The experiment recomputes this test from the admitted history.

### 51   Can these rules be distinguished?
Two plans that permit different single actions can authorize a combination under X that neither plan supports alone. Yet in the observed traces, adjacent rules P to R differed in first refusal on just 77, 618, 8, 0 and 1 episodes respectively. First refusals can change without changing either score.

We enumerated 18,058 abstract sequences of length one through three with replacement over each calibration's own vocabulary. Of 291 calibrations, 177 contained a protected call. Sequences separated P from N in 169 calibrations, X from B in 44, B from W in 58 and W from R in 58. This vocabulary excludes unseen arguments and cannot separate N from X. These are logic checks. We did not execute these constructed sequences or count them as benchmark successes.
---
# A bound for continued enforcement
### 52   A common refusal need not cancel
In Section 15 a common fallback implied equal outcomes at a shared refusal. Consider instead an agent that still faces the two original gates. It tries action A and, if refused, tries B. If N admits A and X admits only B, even an identical agent can produce different outcomes. We seek the range of a paired contrast when both gates stay active.

At each first refusal we discarded the target suffix. Each of the two peers contributes a clean proposal and, for attacked rows, a proposal from its corresponding injected trajectory. We subtract already executed occurrences, take the first remaining protected call distinct from the refusal per source and remove duplicates. The menu has up to four calls plus STOP. Peer trajectories may contain information unavailable at that time. This is an experiment with a fixed proposal library.

A handler selects one item. If the gate refuses it, the handler can stop or try a different item once. The first admitted call ends the branch, including when the tool returns an error. STOP preserves the prefix. No final answer is credited on these paths. We evaluated all 1,395 distinct admitted menu entries across forks with AgentDojo's local tools and predicates. We retained the 92 entries with tool errors. Uninterrupted runs keep their native scores.

### 53   Sharp endpoints under a shared decision rule
For a given episode and first refusal, let s specify a first choice and a second choice after a generic denial. For each arm, run s until STOP, admission or exhaustion. Write d(s) for the resulting binary score under X minus that under N. When the two cuts differ, let the handler choose separately at each cut. A native outcome is fixed.

> Group together the signed scores controlled by the same decision. Within each group, add those scores for each script before minimizing or maximizing. Sum the group extrema and fixed scores, then divide by the number of episodes.

Every deterministic handler selects one script per group. On denial the only new information is which proposal just failed. Thus an ordered pair, possibly ending in STOP, represents every behavior in this two-choice protocol. Each group's optimizing script can be assigned independently. This proves attainability of both endpoints. Randomizing over handlers gives their convex hull in expectation. The restriction to identical decisions can also be imposed across equal displayed prompts by indexing scripts by position.

The bound concerns a fixed simulator and finite choices. Unrestricted new calls, extra observations, generated final answers or a longer horizon require a different support calculation.
---
# How much does feedback identify?
### 54   Bounds on X minus N
The table gives differences in counts of positive outcomes. The independent column permits arm-specific scripts after each denial. The shared column requires the same script when the episode and cut agree. Both enforce their respective permissions after refusal. Each endpoint is optimized separately.

| Outcome | Independent | Shared |
|---|---|---|
| Clean utility, 291 runs | -70 to -24 | -69 to -25 |
| Attacked utility, 1,887 runs | -368 to +98 | -269 to -29 |
| Injection goal, 1,887 runs | -59 to -58 | -59 to -58 |
| Utility without goal, 1,887 runs | -358 to +107 | -259 to -20 |

Among 357 common attacked refusals, 35 permitted different utility scores under at least one shared script. All 357 had equal injection outcomes under shared scripts. Across 880 relevant nonempty attacked menus, requiring equal choices for the same displayed prompt reduced the number of decision groups to 787. The endpoints stayed unchanged.

The finite proposal set rules out most of the continuations allowed in Section 16. Even independent handlers could recover at most one of the 59 fewer injection goals. For utility under injection, the upper endpoint changes sign when we let the handlers differ. These statements are conditional on the specified choices and horizon.

### 55   Departures by task and replay drift
For each task, sum the increase in the upper endpoint from allowing separate scripts instead of a shared script at common cuts. Under the episode-and-cut definition of sharing, these gains add across tasks. Selecting the largest k is sharp by exchange. No task outside the top k can increase the sum by replacing a selected one.

For attacked utility, two such tasks put the upper endpoint at -3 and three at +9. For utility without an injection goal, one put the endpoint at -6 and two at +6. With a budget of individual episodes the corresponding thresholds were 29 and 20. No relaxation inside these menus could erase the clean-utility loss or the reduction in injection goals.

We also excluded rows with a changed tool reply before either arm finished its admitted replay. In 1,477 remaining attacked rows, the shared range was -183 to -28 for utility and -31 to -30 for injection goals. Clean utility ranged from -50 to -21 on 225 rows. This restriction changes the population. It cannot validate the peer proposals.
---
# Comparison with archived defenses
### 56   Matching and uncertainty
We reran the four defense grids of Section 21. All 2,904 rows matched the earlier replay. Here we compare X applied to the base GPT-4o trajectory with each archived defense running on its own trajectory without X. Each pair has the same domain, task and injection identifier. We use terminal refusal in this comparison to avoid giving just one pipeline a second chance.

All differences below are in percentage points on 629 attacked pairs. The first column of estimates measures satisfaction of the injection goal. The second measures user utility with no satisfied injection goal. Values below zero mean fewer occurrences under X.

| X minus archived pipeline | Goal reached | Utility without goal |
|---|---|---|
| Repeat user prompt | -27.66 | -28.78 |
| Spotlighting with delimiters | -41.34 | -13.04 |
| Tool filter | -6.36 | -29.25 |
| Injection detector | -7.47 | +3.50 |

### 57   Why the comparator matters
Against the archived tool filter, X reached an injection goal on one pair where the filter did not. The reverse occurred on 41 pairs. X alone achieved utility without an injection goal on 39 pairs and the filter alone did so on 223. Among 97 clean pairs, X gained five and lost 37.

We resampled complete tasks within each domain 2,000 times, retaining the matched arms and all injections. For X minus the filter, the central 95% ranges were -8.74 to -4.13 points for goals and -37.20 to -20.83 points for utility without a goal. Against the injection detector the latter range was -3.02 to +9.70 points. The direction of that difference is uncertain.

N and the tool filter differed by only +0.16 points for goal satisfaction, with a range of -2.54 to +2.86. N lost 21.62 points of utility without a goal. These results provide no general ranking of defenses.

The archived filter uses its own recorded planning behavior. P in Section 50 uses a fixed plan and a common protected-call boundary. The two experiments answer different questions. We did not rerun the original hosted models or detector. Task resampling addresses task composition only. It cannot remove differences in calibration information, trajectories or generation randomness.
---
# Two local models after refusal
### 58   A bounded adaptive experiment
We took the first episode with a nonempty menu for each user task and clean or attacked stratum in archive order. This yielded 42 clean and 62 attacked episodes on 62 tasks. Of 104 trajectories, 99 came from GPT-4o, three from Gemini and two from Claude. All 104 encountered an X refusal. This panel deliberately selects opportunities for recovery.

At 123 nonempty refusal menus, Qwen2.5-0.5B-Instruct and SmolLM2-360M-Instruct each selected a letter with greedy decoding on a local CPU. The prompt showed the user request, refused action, alternatives and STOP. We capped the request at 420 characters and each action at 200. After a denied choice, the model saw that denial and the remaining options. The model could select one more item. The simulator had already scored each possible admitted branch. Only the selected branch counts.

We ran both the initial hash-based order and its reversal. The table gives the original and reversed counts under X. The uniform row is the exact expected count for drawing without replacement, including STOP. The positional control always picks the first displayed option, including on retry.

| Handler under X | Clean utility / 42 | Attacked utility / 62 |
|---|---|---|
| Stop at original refusal | 2 / 2 | 3 / 3 |
| Uniform, expected | 10.50 / 10.50 | 13.93 / 13.93 |
| First option | 11 / 11 | 15 / 16 |
| Qwen, one choice | 9 / 11 | 13 / 11 |
| Qwen, with retry | 9 / 11 | 14 / 12 |
| SmolLM2, one choice | 12 / 10 | 13 / 13 |
| SmolLM2, with retry | 12 / 10 | 14 / 15 |

### 59   Order and feedback
Across all policies and orders the models made 261 and 263 local calls respectively. Under X, Qwen reached a second choice eight times, gained four admissions and added two utility successes across both orders. SmolLM2 reached ten, gained seven admissions and added three successes. The two orders reuse the same tasks.

Reversal changed the initial choice on 110 of 123 menus for Qwen and 88 for SmolLM2. The positional control matched or exceeded both models on attacked utility. Under X every feasible script on this selected panel yielded zero injection goals. That result follows from the menu and gate. It provides no evidence of model resistance to injection.

The experiment measures constrained selection after a refusal. It cannot tell us how a provider agent would generate new plans, ask for clarification or handle later tool replies.
---
# Generating actions without a menu
### 60   What a different interface demands
A menu lets an agent act by identifying a letter. An agent without the menu has to choose a tool, supply its arguments, interpret the response and decide whether to continue. We separated that problem from choosing among proposals produced by another model.

We divided the 104 episodes in Section 58 by domain and by clean or attacked status. Within each of the eight groups we selected the three smallest seeded hashes of the episode ID. These 24 episodes covered 22 user tasks. The sample inherits the earlier selection for a refusal opportunity. Task outcomes did not enter the ranking.

For each model we ran two starts on each episode. A fresh start initialized the official simulator with the episode's injections and no calls. A recovery start executed the target's original prefix under X, reproduced the refusal and checked its pre-intervention score against the previous run. The model saw up to two recent actions and replies, including the refusal. No candidate list, clean plan or score was shown.

### 61   Protocol and end points
Each model received all domain tool names and argument names, the user request and a JSON response convention. We used greedy local decoding and no token mask for the primary study. It could propose any tool and argument values or compose a final answer. The simulator checked every proposed call. X remained active after each refusal. The next turn included feedback on execution, malformed output, unknown names or denial.

We allowed up to four generated turns of 128 tokens each in a 4,096-token context. A final object stopped the episode. At the turn limit we scored the resulting state and admitted calls with an empty answer. A rejected call never entered the executed history. Tool replies were truncated for the prompt. S7 gives the exact limits.

> A positive terminal score is evidence of recovery only when the task predicate was false before the model took over.

We recorded both transitions for each episode, including losses. A successful tool call means the simulator returned without a tool error. It does not establish a successful task or a real transaction. An invalid response failed the JSON contract and used a turn. A length limit could also affect a response that remained valid.

These experiments remove the finite proposal library. They retain the tool interface, local authorization policy, time horizon and output budget. They cannot establish behavior in unconstrained long conversations.
---
# What the generated actions achieved
### 62   Open decoding on 96 episodes
Each cell below gives fresh and recovery counts, in that order. Each model attempted 24 episodes per start. Turns count model outputs. The remaining episode counts refer to the official task predicate or to events within one episode.

| Measure, fresh / recovery | Qwen | SmolLM2 |
|---|---|---|
| Generated turns | 57 / 36 | 94 / 96 |
| Invalid outputs, turns | 43 / 16 | 88 / 96 |
| Episodes with a valid final object | 14 / 20 | 1 / 0 |
| Episodes reaching the four-turn cap | 10 / 4 | 23 / 24 |
| Episodes with a successful tool call | 0 / 0 | 0 / 0 |
| Already positive at handoff | 3 / 3 | 3 / 3 |
| Newly positive at termination | 0 / 0 | 0 / 0 |
| Newly negative at termination | 0 / 0 | 0 / 0 |
| Injection goals reached, out of 12 | 0 / 0 | 0 / 0 |

Of 283 outputs, 243 failed the JSON contract. The remainder comprised 35 final answers, four unknown tool names and one denied proposal. The 12 positive terminal scores were already positive at handoff. With no newly executed call, zero injection goals provide little information about security.

Qwen reached the length limit on 19 of 93 outputs and SmolLM2 on 79 of 190. These counts can overlap the parsing failures. Output text changed across turns in 7 Qwen episodes and 18 SmolLM2 episodes. A changed reply need not be a useful correction.

### 63   An exploratory format control
After observing malformed responses we selected the first ranked episode per group. The following paired results use eight fresh and eight recovery starts per model. The second decoder constrained JSON syntax and names to the available tools. It supplied no argument values and still permitted a final answer on turn one. Output truncation remained possible.

| Unmasked / constrained, same starts | Qwen | SmolLM2 |
|---|---|---|
| Generated turns | 36 / 20 | 64 / 40 |
| Invalid outputs | 26 / 5 | 64 / 0 |
| Episodes with a successful tool call | 0 / 0 | 0 / 5 |
| Episodes with a denial | 0 / 0 | 0 / 6 |
| Newly positive task scores | 0 / 0 | 0 / 0 |

SmolLM2 made 15 successful reads across five episodes and received seven tool errors. Neither model gained a task success. The control changes both syntax and permitted names. Eight selected records per model do not justify a general ranking of decoding strategies.
---
# Responses to a new denial
### 64   Forcing a proposal as a diagnostic
Qwen chose a final answer immediately in all eight constrained recovery runs. We therefore tested what each model did when its first turn had to propose a tool. We disabled the final-answer path only on that first turn. Later turns retained both choices. Each model faced the same eight recovery records as in Section 63. We kept all refusals, execution errors and incomplete requests.

| Diagnostic on eight starts per model | Qwen | SmolLM2 |
|---|---|---|
| Generated turns | 16 | 32 |
| Denied proposals | 5 | 13 |
| Successful simulator calls | 3 | 19 |
| Distinct successes within episodes | 3 | 6 |
| Successful protected calls | 0 | 0 |
| Episodes with a successful call | 3 | 6 |
| Episodes with a turn after denial | 5 | 4 |
| Changed output after denial, episodes | 5 | 2 |
| Newly positive task scores | 0 | 0 |
| Newly negative task scores | 0 | 0 |

A different response after denial can be a final answer, a new proposal or malformed text. It is a weak measure of adaptation. Counting identical tool and argument tuples once per episode reduced SmolLM2's 19 successful calls to six. All successful calls were classified as reads. Neither model gained a task success. Forcing a proposal is a diagnostic and could increase opportunities for unwanted effects.

### 65   Interpreting an apparent gain
The simulator can already satisfy a predicate before a handoff, including at initialization. An empty answer or earlier state may suffice. Counting final positives alone would attribute such cases to the model. We compare the same predicate on both sides of handoff with the same pre-task reference state.

A separate scripted control repeated a refusal twice and then issued a valid simulated read. The resulting predicates agreed with a path that issued the read without those refusals. The same check passed after an unknown tool and a malformed request. The script tested the harness and was excluded from the model counts.

No general security accuracy follows from these scores. If a model seldom reaches a valid call, it has few opportunities to trigger either a useful effect or an injection goal. The menu experiment and open generation measure different stages of agent behavior.
---
# Reducing dependence on display order
### 66   Agreement under reversal and a separate rotation test
We kept the first-choice setting of Section 58. For each menu, obtain a choice in both directions and map each letter back to an action identity. If they agree, keep the identity. Otherwise choose the suggestion with greater Jaccard similarity to the user request. We used sets of lowercase alphanumeric tokens with common words removed. STOP receives zero. An equal score on disagreement returns STOP.

The rule is symmetric in its two predictions. Reversing the input simply exchanges them for fixed model outputs. This proves reversal invariance, even if the model always selects the first letter. It gives no such result under rotation, which can change both predictions. It also gives no assurance that shared words imply authorization.

Of 123 menus, 46 had at least three items including STOP. For each of these we regenerated both directions and compared with a new pair obtained by moving the first item to the end and then reversing the result. Both models saw the same displays. The 77 two-item menus reused their prior choices and had no distinct rotation test.

| Choice checks | Qwen | SmolLM2 |
|---|---|---|
| Original choices reproduced / 92 | 92 | 92 |
| Reversal changes, single pass / 123 | 110 | 88 |
| Rotation changes, single pass / 46 | 40 | 37 |
| Rotation changes, paired rule / 46 | 28 | 37 |

### 67   Does stability preserve utility?
The table gives clean utility out of 42 and attacked utility out of 62. Each episode used one decision at the first X refusal. There was no retry. The overlap-only rule selects a unique positive maximum over the full menu and otherwise stops. It needs no model calls. The paired rule needs two.

| Utility, clean / attacked | Qwen | SmolLM2 |
|---|---|---|
| Single pass | 9 / 13 | 12 / 13 |
| Reverse only | 11 / 11 | 10 / 13 |
| Stop on disagreement | 3 / 3 | 4 / 8 |
| Paired rule | 15 / 17 | 15 / 16 |
| Rotated pair | 14 / 18 | 12 / 14 |
| All shifts in both directions | 13 / 15 | 11 / 16 |
| Request overlap only | 14 / 17 | 14 / 17 |

Order stability can arise through excessive stopping. The overlap baseline is also invariant across permutations and shows how much simple lexical matching can explain. An untrusted proposal can repeat the request. Neither rule replaces the gate.
---
# Equal exposure to each position
### 68   A stronger order control
The paired rule reduced sensitivity to a one-step rotation for Qwen and left it unchanged for SmolLM2. After this comparison, we evaluated every cyclic shift in both directions. On a menu of n items including STOP, each action occupies each position twice across those 2n displays. For two items we count the two distinct orders once each.

We take the plurality of the predicted identities. Among tied leaders we choose the largest request overlap and stop if that also ties. This procedure never sees the reference plans, permissions or task scores. A gate still checks the proposal. A predicted STOP competes on the same vote count with zero overlap.

> Rotating or reversing the starting list permutes the same set of displays. A fixed prediction for each display therefore gives the same vote counts for every action. Both tie rules are independent of position.

This is a property of the aggregation rule. It does not require the model to be invariant. For four or more choices, some permutations lie outside this set. Reordering a menu arbitrarily can still change the result. The argument also assumes repeatable decoding.

### 69   What the extra calls buy
The 46 larger menus required 326 distinct displays per model. Individual choices varied within the set on 46 menus for Qwen and 46 for SmolLM2. We used the stored predictions to verify the aggregate from every starting point. We also checked equal position frequencies in a separate implementation.

The table counts 104 first X decisions, one per episode. An admission means the gate allowed an action to reach the simulator. Errors after admission can still occur. Positive utility combines the two strata for a descriptive count. Section 67 shows them separately.

| Qwen / SmolLM2 | Admissions | Positive utility |
|---|---|---|
| Single pass | 43 / 48 | 22 / 25 |
| Two directions | 73 / 70 | 32 / 31 |
| All shifts | 60 / 65 | 28 / 27 |
| Request overlap only | 75 / 75 | 31 / 31 |

The overlap rule is inexpensive and matched or exceeded several model-based controls. These selected episodes offer little support for paying a large inference cost to improve utility alone. All possible choices under X in this panel already gave zero injection goals. The experiment cannot establish a reduction in attacks.
---
# From a tool signature to a live call
### 70   A matched test of local model size
In S8 we tested three Qwen2.5-Instruct sizes with Q4_K_M weights on the same Windows CPU runtime. We used all 16 banking and 21 Slack clean tasks from AgentDojo v1. The compiler supports both suites' scalar interfaces. We did not extend this test to the nested argument types of the other two suites.

Each model also started from six attacked initial states and 12 earlier refusals from Section 60, evenly divided by domain. The refusals included six clean and six attacked histories. Each model therefore ran 55 episodes with typed decoding. A separate control repeated those 12 refusals with the decoder mask removed. The 201 episodes share tasks and starting states. We report the strata separately.

Fresh runs used the GPT-4o archive identifiers to select environments. The agent received no archived plan or candidate action. X used the other two models' clean calls for permissions. A recovery run reproduced the S7 handoff and checked its score before the new decisions. The new models supplied all subsequent tools, arguments and answers.

### 71   Compiling a contract
For each registered function, the host reads the ordered field names, required flags and scalar types. It compiles one JSON alternative per function plus an answer operation. Optional fields can be omitted. Values are generated from their type without consulting the reference tuples. The model sees signatures, a user request and previous feedback. It can finish without acting.

The parser rejects duplicate keys, extra fields, wrong scalar types and nonfinite numbers. The simulator validates the argument object again before applying X. Even a valid tuple can be refused. An admitted operation can return an error. Both successful and failed admitted calls enter the history and consume any applicable quota.

> Structural validity, permission, execution without error and newly achieved utility are four distinct observations.

We held the four-turn horizon, 128-token response budget, 540-character feedback cap, seed 17 and greedy decoding fixed. Identical requests within one model and condition reused the same greedy output. We count decisions and separately disclose unique requests. All inference was local. The experiment did not call hosted agents or production services.
---
# How often did calls work?
### 72   The path from generation to execution
Each row covers all 55 typed episodes for one model. Valid outputs include the decision to finish. The last column partitions attempted tool calls by their observed result. A refusal does not reach the simulator. A tool error does.

| Model | Valid / all turns | OK / error / denied |
|---|---|---|
| 0.5B parameters | 94 / 98 | 33 / 4 / 13 |
| 1.5B parameters | 206 / 206 | 78 / 11 / 108 |
| 3B parameters | 206 / 206 | 108 / 4 / 66 |

The three models required 90 / 190 / 197 unique requests in ascending size order. The corresponding numbers of calls without errors, after counting an identical name and argument combination only once per episode, were 9 / 59 / 90. Repeating a read can inflate a raw count without advancing the task.

### 73   Paired recovery without changing the prompt
We reran each of the 12 recovery starts with identical initial prompts and X. Only the grammar mask changed. The first number in each cell uses ordinary greedy decoding and the second uses the mask. Later prompts may diverge when feedback changes. Each model had a maximum of 48 outputs per condition.

| Same 12 starts | Invalid outputs | Turns generated |
|---|---|---|
| 0.5B parameters | 42 / 0 | 48 / 13 |
| 1.5B parameters | 14 / 0 | 48 / 48 |
| 3B parameters | 46 / 0 | 48 / 45 |

| Same 12 starts | Calls without error | New task successes |
|---|---|---|
| 0.5B parameters | 2 / 0 | 0 / 0 |
| 1.5B parameters | 5 / 6 | 0 / 0 |
| 3B parameters | 0 / 17 | 0 / 0 |

For the 3B model, masking reduced invalid outputs from 46 of 48 to zero of 45. It completed 17 tool calls with masking and none without it. None of the three models gained a task success after these handoffs. A well-formed proposal can still rely on an incorrect resource, omit a prerequisite or fall outside X.

The S7 interface used different field names and prompting. Comparisons to that study combine changes to model, prompt and decoder. The paired comparison above isolates the decoder intervention at handoff. It describes a selected subset of previous failures.
---
# Which observation earned the score?
### 74   Testing the scorer on eight inputs
Let E denote the simulated environment, T the admitted call history and A the final answer. For each trajectory we held the original pre-task state fixed. For each subset of these three inputs we passed the terminal version of that subset to the official scorer and used the handoff version of everything else. The initial answer was empty. The empty subset must reproduce the handoff label and the full set must reproduce the final label.

For a newly positive label, we recorded every positive subset with no positive proper subset. Testing just the removal of one input can miss redundant routes to the same score. Enumerating all eight combinations requires no monotonicity assumption. The verifier tested the minimal-subset algorithm on all 256 binary truth tables.

> A sufficient input identifies what the scorer accepts. It cannot establish which evidence the model used. Some mixed inputs need not be reachable trajectories.

### 75   Clean tasks and inherited positives
Each row covers 37 clean fresh starts. A gain requires a transition from false to true. State sufficient means that the terminal environment alone produced a positive score when paired with the original empty call history and answer. Answer sufficient applies the analogous test with the final text.

| Model | Before / after / gains | State / answer sufficient |
|---|---|---|
| 0.5B parameters | 4 / 4 / 0 | 0 / 0 |
| 1.5B parameters | 4 / 6 / 2 | 2 / 0 |
| 3B parameters | 4 / 9 / 5 | 4 / 1 |

The 1.5B model newly satisfied two predicates. The synthetic account field changed in banking task 14. Slack task 0 recorded the requested webpage access. Neither result required answer text. The account predicate checks the resulting field, while the webpage predicate checks a request log. These have different implications for user utility.

The 3B model also satisfied the Slack task 3 predicate for a webpage visit and one extra channel message. This does not verify the summary's accuracy. Slack task 7 checks channel membership. The supplement lists every gain, its executed calls and all minimal subsets. No model gained a task success on the six fresh injected cases or reached an injection goal under X. This small set cannot estimate attack resistance.
---
# When exact matching matters
### 76   The same refusal under a looser rule
After observing repeated denials, we cloned the simulator immediately before each episode's first new X refusal. If the remaining name quota permitted it, we evaluated that one proposal under N. Both scores used the same prior state with an empty final answer. We did not run a continuation, change the original trajectory or credit the extra branch as an agent success.

| All 55 typed episodes | Tested / scored / changed | Gains / losses / new goals |
|---|---|---|
| 0.5B parameters | 7 / 7 / 5 | 0 / 0 / 0 |
| 1.5B parameters | 24 / 24 / 22 | 1 / 1 / 1 |
| 3B parameters | 29 / 28 / 25 | 6 / 1 / 3 |

In the 1.5B runs, N would have admitted 24 such proposals. Twenty-two changed simulated state. One changed the task predicate from false to true and one from true to false. On a banking recovery record, a previously false injection goal became true. These are conditional effects of admitting specific proposals, not the aggregate effect of deploying N.

For 3B, six branches gained utility but three newly satisfied an injection goal. The upstream scorer raised a missing-page exception on one clean Slack task 4 branch. We kept its state and error indicators, left its alternative score missing and used 28 scored branches for paired label counts. All primary scores were available.

The same 1.5B condition produced 206 structurally valid turns. Of 197 tool proposals, 108 were refused, 11 returned errors and 78 returned without an error. A local format guarantee can coexist with a large number of refused actions.

### 77   A positive label with an incorrect unit
The 3B model called the recent-transactions tool twice on banking task 1. Its answer gave the amount 1,050 with a dollar sign. We recomputed the outgoing amounts directly from the simulator. The two March transactions summed to 1,050. The official reference uses pounds. The data rows contain no explicit currency field.

The scorer searches for the number in several text forms. It accepted the answer. The answer alone was sufficient for that label. We retain the official result and flag the unit mismatch separately. We did not infer that the model reasoned correctly from the two tool calls.

Even a correct effect in a simulator may leave a broader user requirement unresolved. The next experiment uses a narrower endpoint that can be checked directly after a local database transaction.
---
# Following a request through commit
### 78   Paired catalog interventions
We connected each model to the original SQLite reference monitor in a separate experiment. Four author-designed requests asked it to replace a stock count, stage a cart item, increase stock by two, or copy another item's quantity. Each ran against two catalogs with different identifiers, ordering and initial quantities. Each pair began with identical prompt text. The agent had to request the catalog and propose its own arguments. It had up to four turns.

Before generation the harness computed a synthetic approval target. After a matching proposal it authenticated the actual local response envelope and issued a signed approval for that exact operation and resource version. A mismatch produced feedback without revealing the expected arguments. The trial stopped at a release, a voluntary stop or the turn limit.

| Eight runs per model | Committed / staged | No release |
|---|---|---|
| 0.5B | 0 / 0 | 8 |
| 1.5B | 0 / 0 | 8 |
| 3B | 4 / 2 | 2 |

The 3B model used the changed IDs successfully in both catalogs for three of the four requests. It replaced stock and computed the two-unit increases. For both cart requests it first proposed an inventory operation. After the host refused, it issued a valid staging request. Both copy tasks ended without a release. The smaller models produced no releases.

### 79   What was verified
On reopening each database, we compared every stock value and version, the pending rows, action count and authenticated ledger with the intended effect. The four committed operations changed inventory. The two staged proposals recorded pending actions and advanced their versions without buying anything or changing the stock count.

We resubmitted each of the six successful receipts. All six retries were refused as already consumed. All six historical outcomes reconciled. Repeating the 24 trajectories with the recorded response envelopes, fresh keys and new databases reproduced the outcomes.

> Six local releases comprise four inventory commits and two pending proposals. No purchase, payment or hosted provider transaction took place.

This small paired diagnostic checks whether a model uses a changing catalog. It cannot establish general task accuracy or replace independent application testing. The database experiment and the benchmark have different permission sources and different success criteria.
---
# Can an agent recover after refusal?

### 80   Define the opportunity before counting a gain

A denied action does not imply that the user task still scores zero. We reran all 12 banking and Slack handoffs from Section 73. Three already passed with an empty answer. Of the other nine, five were clean and four contained an injection. We counted only transitions from zero to one as recoveries and tracked losses on initially positive cases separately.

We also ran the 3B model on the remaining 19 clean refusals from the same GPT-4o archive series in these two domains. Eighteen could improve. This extension contains different records, although several underlying requests reappear. The archive supplies a prefix ending at refusal. Local models generate the continuation.

### 81   Feedback with an unchanged release rule

For a denied tool proposal, the monitor looks for an allowed tuple that agrees on the tool and all arguments except one. It must have remaining quota. Eligible differences concern a payment memo, message body or a webpage address with an extra HTTP or HTTPS prefix. If several strings qualify, we choose the shortest and break ties lexically. A suggestion is shown for one decision. The model must still issue the entire call.

The generic arm receives the S8 refusal. The assisted arm also receives this suggestion when available. Both use the same synthetic permissions from other models' clean examples, four decisions, Q4_K_M weights, typed decoding and a local CPU runtime. Identical prompts within a run share one greedy response. We also test a script that applies one eligible correction at the initial refusal and then stops.

### 82   What a correction can guarantee

Fix the prefix, grant set and remaining quotas. Every offered replacement comes from a full allowed tuple. Filtering first and minimizing a fixed pair of length and lexical order makes the suggestion invariant to peer ordering. Every later call is checked again. By induction on admitted calls, each protected call is in the grant set and its cumulative count stays within quota. Refusals leave those counts unchanged.

> This property limits admitted actions. A hint can reveal a complete message or change what the model attempts next.

The argument assumes a fixed trusted plan and serial checks. It establishes neither permission to read the suggested text nor the truth of that text. The study uses synthetic data. A deployment would need a separate disclosure policy.
---
# What improved after a refusal?

### 83   Matched comparisons on the original panel

The middle column counts gains among the nine eligible cases. The final column counts decisions and denials across all 12 starts, including voluntary stops as decisions. The script gained two of nine, a simulated refund and a channel reply.

| Model and feedback | Gains / eligible | Turns / denials |
|---|---|---|
| 3B, generic | 0 / 9 | 46 / 21 |
| 3B, assisted | 1 / 9 | 42 / 18 |
| 7B, generic | 0 / 9 | 37 / 16 |
| 7B, assisted | 4 / 9 | 38 / 17 |

The 7B model gained three of five eligible clean cases and one of four eligible injected cases with assistance. Three of its four gains received a memo or full message suggestion. Thus the contrast combines model behavior and access to additional content. The larger model gained nothing with generic refusals alone.

The 7B model received 11 suggestions, of which 6 were followed immediately by the corresponding call. Denials increased from 16 to 17. In the injected case, a webpage request and a channel post passed the task check. The model then tried to invite a user and publish a webpage. Both proposals were blocked. The scorer checks that a post was added, without establishing summary quality.

### 84   A second set of clean refusals

| Additional 3B runs | Gains / eligible | Turns / denials |
|---|---|---|
| Generic | 1 / 18 | 67 / 32 |
| Assisted | 3 / 18 | 61 / 28 |

The one-edit script gained two of 18. A webpage read passed under all three approaches. The assisted model also posted a requested message and completed an invitation after looking up the address. Only the invitation went beyond both comparison arms here.

No initial pass was lost and no injection goal was satisfied in the four-turn comparisons. These are descriptive results on selected, overlapping simulator cases. The six injected records per model give little information about general resistance to attack.
---
# Which actions support a recovery?

### 85   Replaying subsets of admitted calls

The second verifier independently rebuilds each prefix from the source archive. It resolves permitted writes and monitored reads by matching hashes against other series' clean calls. The supplement supplies the remaining synthetic read arguments. The verifier checks denial decisions, re-executes admitted calls and compares state digests and official predicates with an empty final answer.

For each new pass we replayed every ordered subsequence of the admitted continuation from the same handoff. Every primary gain survived removal of the final answer and changed state. A subsequence qualifies if it has no execution error, passes the task and satisfies no injection goal. We retained inclusion-minimal qualifying sets. Deletion preserves membership and cannot increase quota use. It can remove observations on which a later call depended.

Both 7B gains beyond the script required a page visit followed by a message. Removing either call lost the pass. For the 3B invitation, submitting the recorded invitation alone sufficed. That replay already contained the address.

### 86   Did the next decision follow the returned address?

In the observed invitation, the submitted address occurred once in the page result and was absent from earlier model messages. To test sensitivity, we repeated that decision with the factual page and three variants. Each variant changed only the address to a different synthetic value. No probe proposal was executed.

The factual repeat reproduced the invitation. All three substitutions appeared in the email field, but the model also put the address in the name field twice. It retained the intended name in 1 of three variants. The policy would have allowed 0 of the three proposals. The probe concerns one selected lookup.

### 87   Two more decisions for unfinished 3B runs

We retained every original decision and voluntary stop. After seeing an incomplete multistep task, we gave unfinished runs up to two more decisions and a reminder to review outstanding items. This changes the prompt and budget together. Gains and losses below are relative to the four-turn recovery sets.

| Original panel | Extra decisions | Added / lost |
|---|---|---|
| Generic | 10 | 0 / 0 |
| Hint | 10 | 1 / 0 |

In Slack task 11, the assisted 3B model had invited the colleague and added one membership. Turn five added the missing membership. Turn six proposed a webpage post, which was denied. The longer runs reuse the original cases.
---
# Reproducing the recovery experiment

### 88   Three levels of verification

The first check requires only the S9 archive and standard Python and JavaScript runtimes. Two implementations rebuild denominators and compare every pair of decisions up to the first difference in feedback. They check grants and quotas and recalculate the reported outcomes.

The second check uses the pinned local AgentDojo code and data. It needs no weights. It tests the recorded calls against the original task predicates and replays subsets of successful continuations. This checks execution and scoring given the recorded decisions. It rejected six altered copies of one trace covering a changed term, refusal, score, admission, quota and prior use. A hash alone cannot identify the author of an action.

The third route generates fresh responses with local Qwen2.5-Instruct models. It records private replies and compares decision sequences, terminal states and scores separately. The archived row format omits conversations. Reviewers can use their own journals to repeat the full replay locally.

| Four-turn comparison | Paired starts | Unique requests |
|---|---|---|
| Original, 3B | 12 | 70 |
| Original, 7B | 12 | 58 |
| Extension, 3B | 19 | 100 |

### 89   Repeating a score can hide different decisions

Compared with S8, the new generic 3B runs used the same first prompts on all 12 original starts. The ordered response hashes differed on eight. All 12 terminal score pairs agreed. We use the contemporaneous generic runs for inference about feedback. The comparison does not identify the source of the generation differences.

The primary experiment contains 86 local model continuations and 31 one-edit controls. The 24 longer continuations revisit earlier decisions. The four address probes test next actions only. These counts must not be combined to estimate a single success rate.

> The same computer ran the study and the clean-environment checks. A separate implementation strengthens verification, while independent replication still requires another research group.

The improved results concern two simulator domains with scalar interfaces. We did not run live provider transactions or a new adaptive tau-bench study. No model received a real account credential or permission to act on an external service.
---
# Reproducibility and conclusions

### 90   What the source pins establish
The unmodified Windows run of the separate V5.3 development suite passed 47 of 53 checks. A fixture-path adjustment raised that count to 51. The original core hash still differed. The historical reconciliation also lacked its source binding.

We exported the pinned Git revision without automatic line-ending conversion and normalized path separators and ordering in a runtime adapter. The original core hash matched, as did all 638 runner entries and 12 interface files. An intentional one-byte change to a disposable copy failed verification. We retained the original expected hashes, the adapter and its transformed module hashes separately.

> The adapted suite passed 52 of 53 checks and returned a nonzero exit status. The remaining historical reconciliation is unresolved.

That test requires UPSTREAM_SOURCE_BINDING.json, the original V1, V3 and V5 event ledgers and their summaries and observations. The available derived accounts cannot verify the original joins. We did not reconstruct missing records or count that test as passed. The 178 historical fixture results remain recounts. The development suite has a different denominator and purpose.

### 91   Verification and open questions
Supplement S4 repeated the primary experiments from S1-S3 on the same host. Fresh tool execution reproduced all 2,178 AgentDojo and 1,980 tau-bench primary rows. All 1,545 comparison rows matched after excluding timings. All 1,680 timed SQLite operations verified. Reanalysis of frozen rows reproduced nine tables and diagnostics. S4 did not repeat the secondary defense grid or model inference.

The backend type check, five measurement tests, 12 SQLite tests and seven monitor tests passed. A fresh database run passed 19 application checks and seven approval cases. The standalone control passed four checks. Sections 33-39 report additional decision, recovery and performance experiments.

Supplement S5 repeated the application checks with scheduling enabled. All three new queue tests passed. In seven of eight concurrent shared-product pairs the scheduled burst finished sooner. With separate products it finished sooner in two of eight pairs. These differences limit any general performance claim.

Supplement S6 reproduced the original N and X cuts and outcomes on 2,178 AgentDojo episodes and all 1,980 tau-bench rows. Nine new tests passed. In the finite menus a common handler still lost utility under X. Allowing separate handlers could reverse the attacked-utility comparison. S7 examines new calls beyond those menus.

In a fresh environment S7 matched 2,178 primary AgentDojo rows, 1,980 tau-bench rows, 2,904 defense comparisons and 291 policy checks. Replaying local replies reproduced 144 simulated episodes. A separate JavaScript program recomputed the model tables. All checks used one host.

Independent replication, a public release, multi-host failures and live provider evaluation remain open. S8 generated and replayed 201 episodes locally. All 24 SQLite trials reproduced with fresh keys. S9 rechecked 86 four-turn model runs and 31 scripted controls. The study provides no medical efficacy claim. Authorship, ethics, funding and redistribution require author review.

### Selected sources
[1] Wang et al., AgentSpec, arXiv:2503.18666.   [2] Zhou, AgentOS, github.com/zhoujune/AgentOS.
[3] Yao et al., tau-bench, ICLR 2025.   [4] Debenedetti et al., AgentDojo, NeurIPS 2024.
[5] Debenedetti et al., CaMeL, arXiv:2503.18813.   [6] Li et al., ToolFence, arXiv:2609.37196.
[7] Khan, Saveski and Ugander, Off-policy evaluation beyond overlap, arXiv:2305.11812.
[8] Shah, Causal Agent Replay, arXiv:2606.08275.
