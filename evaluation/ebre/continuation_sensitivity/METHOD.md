# Sensitivity to arm-specific fallback scripts

The study asks how many displayed histories would need to allow separate continuation scripts for policies X and N before an archived contrast could change sign. S6 already reports shared-script and unconstrained endpoints. This analysis fills the gap between those endpoints with an explicit finite budget and identifies the histories in each endpoint witness. It applies the breakdown-frontier idea to an archived agent evaluation. The mathematical ingredients are established.

For each displayed history h and arm a, let F(h,a,s) be the sum of signed endpoint counts for a supported script s. Each occurrence receives the same script within an arm. Outcomes follow the existing two-choice menu and are evaluated under continued enforcement. Fix the potential-outcome table, the displayed information and supported scripts. For a chosen metric, define U(h) as the maximum of F(h,X,s) + F(h,N,s) over a common script. Define V(h) as the sum of the separate arm maxima. For one-arm histories V(h) equals U(h).

**Finite statement.** The upper endpoint at budget k is the fixed contribution plus the sum of U(h) and the k largest positive gains V(h) − U(h). Reverse max and min to get the lower endpoint, selecting the largest downward gains. Each eligible history costs one unit, even when it contains many archived occurrences.

For a fixed subset of split histories, the optimal value decomposes across histories because scripts have no cross-history constraints. A split adds its own gain to the optimum. Selecting the largest nonnegative gains under a unit-cost budget is optimal. The chosen scripts and split histories attain the endpoint. The result identifies extrema for the stipulated finite class. Interior integer counts may be unattainable. The lower and upper witnesses can differ, and the three metric-specific upper endpoints need not share a witness.

| Endpoint | X minus N with no split | X minus N with all shared histories eligible | First nonnegative upper endpoint | First positive upper endpoint |
|---|---:|---:|---:|---:|
| Task utility | [-269, -29] | [-368, 98] | 28 | 29 |
| Injection goal | [-59, -58] | [-59, -58] | Unattainable | Unattainable |
| Utility and no injection goal | [-259, -20] | [-358, 107] | 19 | 20 |

The pooled result covers 1,887 existing attacked records and 226 shared histories where a split is possible. The zero-utility-contrast witness changes scripts at 28 histories covering 58 arm-level continuation occurrences. The zero joint-success-contrast witness uses 19 histories covering 40 occurrences. Full splitting preserves the script equality within each arm's identical histories. All four domain-level injection-goal intervals are also unchanged. For utility, banking can already have a positive contrast at zero budget. Slack first admits a nonnegative value at 22 histories, workspace at 18, and travel remains negative throughout. Full curves, domains and proposed menu-script witnesses are in evidence/sensitivity.json.

The 160 exhaustive controls enumerate 22,406 assignments and check both endpoints at every budget. At zero budget all 15 metric/domain panels equal the existing S6 bounds. The budget counts displayed histories. It gives neither a probability of real model deviations nor a confidence statement about new tasks. Archived offer support, fixed outcomes, analyst-defined history representations and independent assignment across groups all constrain these results. The broader finite-menu inequalities and JR1's rectangular-region finding remain in force.

Masten and Poirier's breakdown-frontier framework establishes the sensitivity-analysis precedent. Li et al. address replay-based live router evaluation with randomized tool calls and a common continuation, a different design from this finite archived sensitivity analysis. Sunusi's deposited abstract already covers defence-induced censoring and partial identification. Full-text overlap with Sunusi remains unresolved. This follow-up claims a specified audit for how sensitive a recorded comparison is to policy-dependent continuation. It makes no priority claim for sensitivity analysis or finite optimization.

- Matthew A. Masten and Alexandre Poirier, [Inference on Breakdown Frontiers](https://arxiv.org/abs/1705.04765).
- Yunhe Li et al., [Auditing the Value of Replay Preferences for Tool Routing in Language Agents](https://arxiv.org/abs/2612.13153).
- Aliyu Ahmad Sunusi, [Non-Completion Is Not Prevention](https://doi.org/10.21203/rs.3.rs-11885980/v1).
