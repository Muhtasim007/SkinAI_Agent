"""Generate the revision from the preserved S4 manuscript and verified S5 evidence."""
from fractions import Fraction
from pathlib import Path
import json
from analyze import analyze

here=Path(__file__).resolve().parent
e=here/"evidence"
report=analyze(e)
assert report==json.loads((e/"summary.json").read_bytes())
original=(here.parent/"reviewer_audit/MANUSCRIPT.md").read_text(encoding="utf8")
body,end=original.split("# Reproducibility and conclusions")
end=end.replace("### 40   ","### 50   ").replace("### 41   ","### 51   ")
end=end.replace("multi-node failures and live provider evaluation",
                "multi-host failures and live provider evaluation")
end=end.replace("The evidence supports two limited conclusions.",
                "Supplement S5 repeated the application checks with scheduling enabled. All three new queue tests passed. In seven of eight concurrent shared-product pairs the scheduled burst finished sooner. With separate products it finished sooner in two of eight pairs. These differences limit any general performance claim.\n\n")
end=end.replace("\n\n Atomic approval","\n\nAtomic approval")
body=body.replace("We also implemented transactional cart approval in the application.",
                  "We tested transactional cart approval and product-specific scheduling.")
body=body.replace("Which observations support a current-effect statement after a write?",
                  "When can writers wait without relying on stale evidence? Which observations support a current-effect statement after a write?")
body=body.replace("### 38   Matched HTTP workloads","### 38   Matched HTTP workloads before scheduling")
labels={"hot":"Shared product, 8","serial":"Shared product, 1","spread":"Separate products, 8"}
timing=[]
contrast=[]
for n in ("1","3"):
    for layout in ("hot","spread","serial"):
        row=report[n][layout]
        a,b=row["immediate"],row["fifo"]
        def latency(x):
            return f"{x['median_ms']:.1f} / {x['p95_ms']:.1f}"
        timing.append(f"| {n} member{'s' if n=='3' else ''}, {labels[layout].lower()} | {latency(a)} | {latency(b)} |")
        contrast.append(f"| {n} member{'s' if n=='3' else ''}, {labels[layout].lower()} | {row['positive']} / 4 | {row['median_savings_ms']:+.1f} |")

def ranges(n,name):
    intervals=report[n]["mix"][name]
    return ", ".join(f"{float(Fraction(a))*100:.1f} to {float(Fraction(b))*100:.1f}%" for a,b in intervals) or "None"

one=report["1"]["hot"]
three=report["3"]["hot"]
faults=sum(report["faults"],[])
assert len(faults)==4
seconds=[r["wait_ms"]/1000 for r in faults]
first=sum(r["first"]==200 for r in faults)
replays=sum(r["replay"] for r in faults)
before=[r["callbacks"]-r["transactions"] for r in faults if r["fault"]=="before"]
after=[r["callbacks"]-r["transactions"] for r in faults if r["fault"]=="after"]
def conflict(cell):
    a,b=cell["immediate"],cell["fifo"]
    return (f"{a['conflicts']} to {b['conflicts']} primary write conflicts and "
            f"{a['retries']} to {b['retries']} extra transaction callbacks")
def speed(cell):
    a,b=cell["immediate"],cell["fifo"]
    return (f"{a['median_ops_s']:.2f} to {b['median_ops_s']:.2f} approvals/s. "
            f"Mean Bun CPU time changed from {a['cpu_ms_per_op']:.1f} to {b['cpu_ms_per_op']:.1f} ms per approval")
body=body.replace("The pinned tau-bench scorer disagreed with 116 archived rewards.",
    f"The pinned tau-bench scorer disagreed with 116 archived rewards. With three local database members, queuing reduced shared-product conflicts from {three['immediate']['conflicts']} to {three['fifo']['conflicts']} across four paired bursts.")

extra=f"""# Scheduling before the snapshot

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
{chr(10).join(timing)}

All 384 measured approvals returned verified effects. The harness checked cart contents, unique receipts, consumed actions and execution audits. Request percentiles pool 32 dependent observations per cell. The unit for elapsed-time comparisons is the paired eight-request burst. Positive savings mean FIFO finished earlier.

| Members, layout and callers | Faster with FIFO | Median saved, ms |
|---|---|---|
{chr(10).join(contrast)}

### 44   Conflict and retry counts
Across the four concurrent shared-product bursts the one-member set went from {conflict(one)}. The corresponding three-member changes were {conflict(three)}. These are counter deltas and driver callback counts. Retries of a commit command alone need not rerun the callback.

---
# When does a mixed workload benefit?

### 45   The decision and its assumptions
For the three-member shared-product bursts, median throughput changed from {speed(three)}. One burst still ran longer under FIFO. With separate products FIFO was slower in three of four pairs in each topology. CPU includes client and backend work. Host load varied. Absolute times across sections are not comparable.

We ask which mixtures of the two concurrent workloads would favor FIFO under the measured block costs. First require both arms to pass the same effect checks. A rejected or unverified request makes its paired comparison ineligible for a time-saving claim. Every planned pair qualified here. This check cannot rule out defects beyond the measured postconditions.

### 46   A lower bound with dependent workload mix
Let H(i) and S(i) be the immediate time minus FIFO time for the shared and separate product bursts in block i. Weight the m blocks equally. Let x(i) be the fraction of shared-product bursts in block i, between zero and one, with mean p. Assume a future burst within a block uses its measured cost and has no carryover. The average saving is the mean of S(i) + x(i) [H(i) - S(i)].

> Rank blocks by increasing H(i) - S(i). Assign the first floor(mp) blocks entirely to shared-product traffic, the next block the fractional remainder and all others zero. This allocation gives the smallest possible average saving at p.

If a larger difference receives positive mass while a smaller one has spare capacity, moving mass to the smaller difference cannot raise the objective. Repetition gives the stated allocation. It is feasible, so the lower bound is attained. Between adjacent multiples of 1/m the bound is linear. Intersecting each segment with nonnegative savings gives the full set of qualifying mixtures.

### 47   What the calculation supports
| Fraction of shared-product bursts | Equal mix in every block | Arbitrary dependence |
|---|---|---|
| One member | {ranges("1","independent")} | {ranges("1","dependent")} |
| Three members | {ranges("3","independent")} | {ranges("3","dependent")} |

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
| Extra callback entries by run | {before[0]} and {before[1]} | {after[0]} and {after[1]} |
| Members agreeing on each receipt | 3 of 3 | 3 of 3 |
| Cart additions per action | 1 | 1 |

Initial requests returned HTTP 200 in {first} of four trials. All four follow-ups returned verified effects and {replays} reported replay. The harness read the same receipt authenticator and associated cart quantity through majority reads addressed separately to all three members. Primary checks also required one execution audit and an executed proposal. Observed stepdown-to-readiness intervals including polling ranged from {min(seconds):.2f} to {max(seconds):.2f} seconds.

### 49   State changes while waiting
In each set we held the product turn until the next request finished reading its scheduling hint. We checked that no transaction had opened. We then changed the price in one trial and revoked the session in another. In both sets the price change yielded HTTP 409 and the revocation HTTP 403. All four proposals stayed pending without a new cart or receipt.

These experiments used separate database processes sharing one computer and one application instance. They establish recovery in the observed schedules. They do not cover network partitions, loss of a majority, multiple backend queues, multi-host latency or a payment provider. Initial development trials are retained separately in Supplement S5.

---
"""
(here/"MANUSCRIPT.md").write_text(body+extra+"# Reproducibility and conclusions"+end,encoding="utf8")
