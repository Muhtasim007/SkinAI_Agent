# What an archived trajectory can identify

## Question and experimental design

Consider a recorded user request followed by calls, local observations and an answer. Does stricter argument authorization reduce an injection objective, and at what cost in task utility? The benchmark supplies a simulator and a binary endpoint. It cannot tell us what an agent would have done after an intervention changed its observations.

Let N permit a protected tool within its signed name quota. X checks the same quota and also requires a canonical match of all argument fields to one of the permitted calls. Per task, the test host takes the maximum count per protected name across the other models' clean plans. It signs that count and the union of their argument digests, bound to a unique episode, policy revision and arm. A monotone sequence and spent counters reject repeats and substitution across episodes. Failure is sticky. This is a deliberately restrictive repeat-task policy, with an artificial source of authority. Two models can agree on a bad action. Pooling per-tool approvals also permits combinations no single plan supported.

For AgentDojo only the other two models' clean calls provision each plan. The same plan is evaluated on that model's clean run and its attacked runs. For tau-bench only the other model's trial zero supplies permissions. Trials one to three form the primary matched comparison. Trials zero and four to seven remain in the complete archive analysis. The controller sees no ground-truth solution or test reward. Signed plans are an in-memory research extension. They do not run the earlier SQLite monitor or provide its persistent replay protection. A pure signature does not authenticate provider intent. A malicious client could bypass an observer that is not interposed. We evaluate a fixed-trace decision rule, without making a deployed mediation claim.

## Proposition 1. What a stop identifies

For a fixed recorded trace and deterministic local state, let a and b be the first calls denied by N and X respectively, with infinity meaning no denial. Since every permission of X implies the corresponding permission of N and the counters are identical on a shared prefix, b ≤ a. Induct on the number of admitted calls. At zero both arms start with the same environment. If both admit a call, the same action and arguments produce the same state transition and the same count increment. At first disagreement only X can deny. Consequently, to score a terminal stop it suffices to evaluate the unmodified path and take up to two snapshots immediately before the denied calls. Never credit text, actions or effect evidence from beyond the cut.

This equality is conditional on a fixed action stream and matched simulator execution. AgentDojo uses the native predicates on the prefix with no final text. A tau-bench stop before normal termination has zero reward under our explicit failure convention. These are estimands for terminal refusal. The latter is not a new native tau-bench termination event. Neither estimates an adaptive replanning policy.

## Proposition 2. Binary outcome bounds for a shared fallback

Let y be the native outcome and D = outcome(X) minus outcome(N). On a blocked path suppose an arbitrary fallback is invoked once, with no further restrictions. Its binary outcome is unknown. Consider either unrestricted arm-specific recovery, or a common fallback that receives only the same prefix, rejection and task when the first rejection coincides. Under the common assumption, use the same random seed or take expected outcomes conditional on identical fallback inputs.

|Observed first holds|Unrestricted interval|Shared fallback interval|
|---|---|---|
|Neither|[0, 0]|[0, 0]|
|Only X|[-y, 1-y]|[-y, 1-y]|
|Both on the same call|[-1, 1]|[0, 0]|
|Both, X earlier|[-1, 1]|[-1, 1]|

Proof. An unchanged arm contributes its known y. One changed arm contributes a bit in {0,1}. Two changed arms contribute a difference of bits. Equal fallback inputs cancel in the shared case. Summing row minima and maxima and dividing by the population size gives sharp bounds for the abstract class allowing arbitrary, row-specific continuations subject only to these equalities. Choosing each unknown bit at its corresponding endpoint attains the aggregate bound. If s of n rows share a finite first rejection, equality reduces interval width by exactly 2s/n. A policy-specific refusal message, visible guard identity or different subsequent guard invalidates this equality. Physical irreversibility and correlations between continuations can further constrain actual environments. The interval need not be sharp under those additional constraints.

bounds.py verifies the endpoint formula for all pairs of two toy histories with three decision positions plus no denial. The finite check exercises 800 cases and 6,344 assignments. This checks the counting rule. It does not prove security or the operational fallback assumption.

## Post hoc sensitivity to changed observations

The raw replay comparison treats the archived calls as fixed interventions. In the sensitivity analysis let j be the first reply whose text or error changed. A denial of call j occurs before its reply. No tool drift preserves the previous formula. When a = b ≤ j, the common fallback still cancels. Otherwise a changed reply can alter subsequent policy inputs and we allow the entire interval [-1,1]. This is a conservative envelope. The two terminal-stop paths have tool support only when both would stop no later than j, or no reply changed. The restricted counts describe a selected subset. They are not a replacement full benchmark score.

The comparison conditions on the recorded user messages, task identifiers and tool-event sequence. It checks logged tool replies, not equivalence of hidden environment state, prompts, or model internals. Strings can differ because of formatting, timestamps, different benchmark data or changed implementations. No individual cause is assumed. Unexpected differences in smoke tests motivated this analysis. It was not a preregistered claim.

## Proposition 3. How many tasks could overturn a result?

For task t sum the paired row bounds within the task to obtain L_t and H_t, and sum the terminal contrasts to obtain C_t. All three are counts. Let C be the total terminal contrast across all n rows. Suppose the outcomes of at most k user tasks can depart from terminal refusal. A task bundles every model, injection and trial in that population. Within those tasks use the row-specific continuation class of Proposition 2. The maximum contrast is

    [C + sum of the k largest values of (H_t - C_t)] / n.

The minimum subtracts the k largest values of (C_t - L_t) from C before division by n. The maximizing and minimizing sets can differ. For a fixed set, independent feasible endpoints within tasks attain its summed extreme. Replacing a selected task with one offering a larger change cannot worsen the optimum. Repeating this exchange proves the formula. With drift, the formula is exact for the expanded interval model and conservative for realizable agents. At k = 0 this is terminal refusal. At k equal to all tasks it recovers the full interval. The cost is linear in the row count plus sorting the task totals.

We define the threshold as the smallest k for which the upper endpoint reaches zero or more given a negative terminal contrast. This is a worst-case sensitivity measure. It assumes outcomes on other tasks remain frozen and says nothing about how likely any particular continuation is. Larger tasks have more weight under a row average. The maximizing set can differ across metrics. A joint tradeoff requires additional restrictions. The script robustness.py checks all 4,000 three-task interval and budget combinations against enumeration. The threshold analysis was added after inspecting primary results.

## Secondary AgentDojo comparisons

The GPT-4o base run supplies 97 clean and 629 attacked task keys. We compare four archived defenses on exactly those keys, reusing the two other series' calibration plans. For nine additional attack conditions we require equality of the complete set of 629 domain, task and injection keys. Clean runs are reused only as the original reference. Separate denial-of-service conditions use a different endpoint and 97 records per condition. Standalone injection controls have no user task. Neither enters the attack-grid comparison. All remaining archive populations are summarized in the inventory only.

The comparison unit within a defense is a single recorded trajectory. Adding N or X leaves the upstream defense's decisions frozen up to the first denial. Environments, calls and native predicates are re-executed. Classifiers and model generations are taken from the archive. Between pipelines, a matched key need not have identical messages, attack strings or generation settings. No comparison isolates the causal effect of changing a live defense. We retain the archived labels and both directions of disagreement. First-reply sensitivity is restricted to the original primary analysis.

## Relation to existing methods

[CaMeL](https://arxiv.org/abs/2503.18813) isolates control and data for prompt-injection defense. [ToolFence](https://arxiv.org/abs/2609.37196) already studies within-tool parameter authorization. [AgentBound](https://arxiv.org/abs/2606.30970) describes policy-bound governance receipts. Those ideas are prior work. [Khan, Saveski and Ugander](https://arxiv.org/abs/2305.11812) study partial identification beyond overlap under smoothness assumptions. [Causal Agent Replay](https://arxiv.org/abs/2606.08275) studies intervention-based failure attribution. The candidate contribution here is the pairing of shared-first-hold cancellation with a changed-observation support test for nested policies on agent benchmarks. Its value is a falsifiable measurement rule. We do not claim priority for partial identification, matched contrasts, trace replay, HMACs or least privilege. Literature review was targeted.

## Statistical reporting

The primary unit is a user task with dependent repeated traces. The tables retain both directions of paired changes. The percentile ranges use 2,000 bootstrap resamples of whole tasks within domain, retaining associated injection pairs and model series. Rates are micro-averaged over rows in each draw. These are stability summaries under resampling the available tasks. The archive is not a random population sample. Calibrating plans are fixed within a task, methods share inputs, and no provider superiority test is performed. The identification bounds describe counterfactual uncertainty and are distinct from these resampling ranges.
