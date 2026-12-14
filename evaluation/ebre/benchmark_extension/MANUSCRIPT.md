# What agent replays can establish
## Evidence-bound action release and the limits of archived evaluation
When a tool-using agent is stopped, the rest of its archived conversation may depend on a tool reply it would no longer receive. A similar problem arises after a write. A receipt can establish a historical event while the current application state has changed.

### Abstract
We study how to limit claims about tool execution and the effects of an authorization policy. A local monitor distinguishes historical receipts from verified current effects. For nested policies, we derive paired bounds after a first rejection and calculate how many tasks can overturn a result. We replayed 2,178 AgentDojo records from three model series and 1,980 tau-bench conversations from two series using official local tools and task predicates. A secondary comparison adds 8,565 AgentDojo records.

Under terminal refusal, adding exact arguments to tool-name quotas reduced injection-goal satisfaction from 67 to 8 of 1,887 attacked runs. Clean utility fell from 195 to 128 of 291 runs. Under a shared fallback, different outcomes on three of 97 tasks could erase the injection-goal reduction. Erasing the clean-utility loss took at least 24 tasks. The pinned tau-bench scorer disagreed with 116 archived rewards. These traces cannot establish whether stricter permissions help an adaptive agent.

### 1   The motivating case
The original SkinAgent Core experiment used two offline session pipelines. C* is a bounded tool-grounded loop with common input, tool and output checks. D adds public routing, a governed plan that can narrow visible tools, draft verification and receipt-aware finalization. Both search a synthetic catalog and can stage an unapproved pending proposal. Neither can commit a purchase.

The historical recount records agreement for all 178 author-defined V5.3 fixtures. The strict normalizer rejected 72 of 75 acceptable inputs and accepted 17 of 103 hold-required inputs. It delegated checks downstream. These component discrepancies do not demonstrate unauthorized application effects. Two generated families account for 128 correlated fixtures.

All 40 state checks met their mechanical oracles. Workflows ended with 10 completed, 28 unknown and two failed dispositions. No independent semantic task ratings were available. Seven provenance checks passed. Five of six valid mutants were killed (83.33%). Visible-name removal survived, and the seventh mutant was syntactically invalid. A separate historical developer suite retains its reported missing-ledger failure.

### 2   Research questions
Which observations support a current-effect statement after a write? Which contrasts between authorization policies remain identifiable after denial or a change in the tool evidence?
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
We extended the comparison to the original tau-bench test splits [3] and AgentDojo v1 [4]. We replayed archived assistant decisions and simulated tool calls locally. No live model generated new messages. Simulated users in the records retained their original replies. The local application experiment in Sections 3-8 remains a distinct study.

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
# Local cost and study limits
### 25   Earlier transfer pilots
Before the larger replay, the adapted retail test used 11 reference address changes from ten tasks in the pinned 115-task tau-bench split [3]. The new state matched the native tool in all 33 encodings. Gold actions supplied approval. Nine AgentDojo banking plans [4] contributed only their tool-name sequences. All 27 encodings were out of registry and produced no changes. These pilots remain separate from the larger replay.

For each strong arm, replay of 16 archived final responses from two local models produced three inventory commits, three proposals and ten rejections. Eight planner-executor responses used the wrong operation schema. Two single-call responses differed from the approved arguments. This retrospective analysis uses previously observed output. The three hosted clients ran only in dry-run mode.

### 26   Local performance
We measured 42 bursts of 40 operations after warm-up under Windows, CPython 3.12.10 and SQLite 3.49.1 in WAL mode. The measured path included projection, issuance, local release and verification through a new connection. All 1,680 measured operations reached verified effects. No model inference or API cost was included.

| Four resources, no padding | p50 / p95 / p99 in ms | Median operations/s |
|---|---|---|
| B5, one worker | 44.48 / 57.78 / 65.80 | 21.73 |
| B6, one worker | 27.55 / 36.37 / 40.62 | 35.58 |
| B5, four workers | 94.25 / 165.02 / 220.59 | 35.33 |
| B6, four workers | 81.56 / 132.58 / 228.88 | 46.04 |

B5 stores grants through an additional connection. Its timing difference cannot isolate the cost of MAC verification. Readback took a median 17.97 ms in the one-worker B6 row. Each cell contains 120 dependent samples. The p99 estimates are exploratory. A fresh environment repeated all 1,545 comparison rows excluding timings. The one-worker B6 median fell to 17.76 ms on replay.

### 27   Scope and availability
This evidence supports an executable distinction between historical and current claims at one cooperative writer. No remote transaction, medical efficacy, independent replication, public deposit or universal safety guarantee follows. The private supplement retains both the original six development failures and the two remaining after a path adjustment. Original locked inputs and historical paid ledgers remain unavailable. Funding, authorship, ethics and redistribution declarations require author review.

### Selected sources
[1] Wang et al., AgentSpec, arXiv:2503.18666.   [2] Zhou, AgentOS, github.com/zhoujune/AgentOS.
[3] Yao et al., tau-bench, ICLR 2025.   [4] Debenedetti et al., AgentDojo, NeurIPS 2024.
[5] Debenedetti et al., CaMeL, arXiv:2503.18813.   [6] Li et al., ToolFence, arXiv:2609.37196.
[7] Khan, Saveski and Ugander, Off-policy evaluation beyond overlap, arXiv:2305.11812.
[8] Shah, Causal Agent Replay, arXiv:2606.08275.
