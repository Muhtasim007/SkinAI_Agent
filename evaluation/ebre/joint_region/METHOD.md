# JR1: joint attainable contrasts under a shared finite continuation handler

The question is whether the best utility contrast and lowest injection-goal contrast can be attained by the same handler. Separate sharp intervals need not answer that question. This extends the reported estimand, not the mathematical theory of partial identification or convex geometry.

Let g index the same observed-history groups used by S6. Let K_g be the original two-choice menu scripts. For each k, v_g(k) is the sum of signed utility and injection-goal outcomes for all interrupted arms in that group; X has sign +1 and N sign -1. Let c collect fixed uninterrupted/stopping contributions. Continued guard enforcement remains in the supplied potential-outcome table.

**Finite-class proposition.** If every lookup mapping from observed-history groups to supported scripts is admissible and the supplied outcomes remain fixed under that mapping, the deterministic attainable set is D = {c + sum_g v_g(k_g): k_g in K_g}. Allowing a shared randomized lookup handler gives expected contrasts R = conv(D) = c + sum_g conv({v_g(k): k in K_g}). Coordinate projections recover the existing sharp marginal intervals.

**Argument.** A deterministic lookup handler chooses one script for each group, so its vector is in D. Conversely, each collection of choices defines such a lookup handler. Randomizing over the finite lookup functions yields precisely their convex combinations. Distributing products of the group-specific mixture weights proves the Minkowski-sum equality. Applying a linear coordinate projection commutes with the finite sum and extrema. This is a standard finite convexification argument, not a new general theorem.

The best-utility/lowest-goal rectangle corner is jointly achievable only when it lies in R. At this coordinate-extreme corner, any positive-weight deterministic mixture component must attain both extrema, so membership also supplies existence of a deterministic corner witness. This does not imply every interior integer point is attainable deterministically. The implementation retains convex-hull vertices, not the entire discrete set.

A constructed example has feasible vectors (0,0) and (1,1). Separate intervals both equal [0,1], yet the favourable point (1,0) is impossible, even under randomization. This example demonstrates the distinction and is not an empirical agent result.

The implementation repeatedly takes exact integer convex hulls of finite Minkowski sums. Validation enumerates all global lookup choices in 200 small seeded instances (5,345 policies), checks every enumerated endpoint lies in the result, checks every returned vertex is feasible, and independently compares linear-objective extrema. Empirical coordinate projections are also checked against the existing S6 bounds implementation.

## Assumptions and interpretation limits

This is the old S6 two-choice finite menu on previously inspected archived outcomes, not arbitrary adaptive language generation. Grouping, information available to the handler, fixed potential outcomes and admissible cross-group assignments are substantive assumptions. Bound-attaining lookup functions may encode retrospective oracle knowledge; attainability is not a deployable recovery algorithm. The existing binary joint-success endpoint is different from a joint region of two marginal contrasts. Randomization concerns continuation policies, not statistical task resampling. R is an identified set under assumptions, not a confidence region. No independent tasks, fresh model inference, code-refinement theorem or broad priority claim follows.

## Verified finding

The primary 1,887 attacked records form 787 history groups. Their convexified region has vertices (-269,-59), (-29,-59), (-29,-58), (-269,-58), in utility/goal count contrasts X minus N. It is rectangular: the extension yields no tightening over the two existing marginal intervals. All four prespecified domain analyses are rectangular or degenerate rectangles as well. This negative finding must remain in the manuscript and supervisor response. It does not establish the requested novelty threshold for a Transactions journal.
