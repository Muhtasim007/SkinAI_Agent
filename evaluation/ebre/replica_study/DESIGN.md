# Local study plan

Compare the same HTTP approval route with immediate admission and a product-specific FIFO. The primary comparison is eight concurrent users of one product on a three-member replica set. One caller and eight separate products are controls. Repeat on one member to describe topology dependence. The intervention includes a scheduling lookup. Both arms require the same release checks, product and session writes, majority commit and fresh recovery.

Use four independent database initializations per topology on one Windows host. Alternate which topology and arm runs first. Rotate workload order. In each initialization measure eight calls per cell from separate users with one item each. Stage outside the timer and verify the final states afterward. Use one warmup per arm. Respect the application request limit. Exclude pilot and fault runs. Preserve errors. Report pooled request medians and nearest-rank p95, paired burst durations, callback retries, and CPU time. Treat each block as the comparison unit. Do not claim population significance from four blocks.

Test primary changes separately at two transaction boundaries. Check replay and majority durability on distinct members. Check intervening catalog changes, revocation and failure isolation. No live provider, user data, remote service or production database is involved.

The method question is whether a change that reduces contention has a defensible workload envelope when independent-product costs, run variation and safety outcomes are considered jointly. Require effect equivalence before comparing time. Use worst paired block contrasts under the specified workload mix and report the limits of that extrapolation.
