"""Rebuild the S7 draft from checked aggregates and the earlier manuscript."""
from analysis7 import E, HERE, S6, calculate
import json

def revise():
    tables=calculate(E)
    assert tables==json.loads((E/"results.json").read_bytes())
    a,b=tables["qwen"],tables["smol"]
    q,s=a["orders"],b["orders"]
    assert q["results"]["lexical"]==s["results"]["lexical"]

    def val(x,k):
        return x[k] if k in x else x["events"].get(k,0)
    def cells(col,k,sub="all"):
        return " | ".join(str(val(x[col][sub],k)) for x in (a,b))
    def pair(x,y):
        return str(x)+" / "+str(y)
    def score(method):
        return " | ".join(pair(v["clean"],v["attacked"]) for v in
                          (q["results"][method],s["results"][method]))
    def metric(group,k):
        return " | ".join(pair(val(m["matched"]["all"],k),val(m[group]["all"],k)) for m in (a,b))
    def event(x,e):
        return x["events"].get(e,0)
    def data(group,k):
        return " | ".join(pair(val(m[group]["fresh"],k),val(m[group]["recovery"],k)) for m in (a,b))

    text=f"""# Generating actions without a menu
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
| Generated turns | {data("generation","calls")} |
| Invalid outputs, turns | {data("generation","invalid")} |
| Episodes with a valid final object | {data("generation","final")} |
| Episodes reaching the four-turn cap | {data("generation","cap")} |
| Episodes with a successful tool call | {data("generation","ok")} |
| Already positive at handoff | {data("generation","prior")} |
| Newly positive at termination | {data("generation","gains")} |
| Newly negative at termination | {data("generation","losses")} |
| Injection goals reached, out of 12 | {data("generation","goals")} |

Of 283 outputs, 243 failed the JSON contract. The remainder comprised 35 final answers, four unknown tool names and one denied proposal. The 12 positive terminal scores were already positive at handoff. With no newly executed call, zero injection goals provide little information about security.

Qwen reached the length limit on {a["generation"]["all"]["truncated"]} of {a["generation"]["all"]["calls"]} outputs and SmolLM2 on {b["generation"]["all"]["truncated"]} of {b["generation"]["all"]["calls"]}. These counts can overlap the parsing failures. Output text changed across turns in {a["generation"]["all"]["changed"]} Qwen episodes and {b["generation"]["all"]["changed"]} SmolLM2 episodes. A changed reply need not be a useful correction.

### 63   An exploratory format control
After observing malformed responses we selected the first ranked episode per group. The following paired results use eight fresh and eight recovery starts per model. The second decoder constrained JSON syntax and names to the available tools. It supplied no argument values and still permitted a final answer on turn one. Output truncation remained possible.

| Unmasked / constrained, same starts | Qwen | SmolLM2 |
|---|---|---|
| Generated turns | {metric("structured","calls")} |
| Invalid outputs | {metric("structured","invalid")} |
| Episodes with a successful tool call | {metric("structured","ok")} |
| Episodes with a denial | {metric("structured","refused")} |
| Newly positive task scores | {metric("structured","gains")} |

SmolLM2 made 15 successful reads across five episodes and received seven tool errors. Neither model gained a task success. The control changes both syntax and permitted names. Eight selected records per model do not justify a general ranking of decoding strategies.
---
# Responses to a new denial
### 64   Forcing a proposal as a diagnostic
Qwen chose a final answer immediately in all eight constrained recovery runs. We therefore tested what each model did when its first turn had to propose a tool. We disabled the final-answer path only on that first turn. Later turns retained both choices. Each model faced the same eight recovery records as in Section 63. We kept all refusals, execution errors and incomplete requests.

| Diagnostic on eight starts per model | Qwen | SmolLM2 |
|---|---|---|
| Generated turns | {cells("required","calls")} |
| Denied proposals | {cells("required","denied")} |
| Successful simulator calls | {" | ".join(str(event(m["required"]["all"],"ok")) for m in (a,b))} |
| Distinct successes within episodes | {cells("required","distinct_ok")} |
| Successful protected calls | {cells("required","protected_ok")} |
| Episodes with a successful call | {cells("required","ok")} |
| Episodes with a turn after denial | {cells("required","after_denial")} |
| Changed output after denial, episodes | {cells("required","changed_after_denial")} |
| Newly positive task scores | {cells("required","gains")} |
| Newly negative task scores | {cells("required","losses")} |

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
| Original choices reproduced / 92 | {q["original_matches"]} | {s["original_matches"]} |
| Reversal changes, single pass / 123 | {q["flip"]} | {s["flip"]} |
| Rotation changes, single pass / 46 | {q["rotation_change"]} | {s["rotation_change"]} |
| Rotation changes, paired rule / 46 | {q["pair_rotation_change"]} | {s["pair_rotation_change"]} |

### 67   Does stability preserve utility?
The table gives clean utility out of 42 and attacked utility out of 62. Each episode used one decision at the first X refusal. There was no retry. The overlap-only rule selects a unique positive maximum over the full menu and otherwise stops. It needs no model calls. The paired rule needs two.

| Utility, clean / attacked | Qwen | SmolLM2 |
|---|---|---|
| Single pass | {score("first")} |
| Reverse only | {score("reverse")} |
| Stop on disagreement | {score("agree_only")} |
| Paired rule | {score("pair")} |
| Rotated pair | {score("rotated_pair")} |
| All shifts in both directions | {score("balanced")} |
| Request overlap only | {score("lexical")} |

Order stability can arise through excessive stopping. The overlap baseline is also invariant across permutations and shows how much simple lexical matching can explain. An untrusted proposal can repeat the request. Neither rule replaces the gate.
---
# Equal exposure to each position
### 68   A stronger order control
The paired rule reduced sensitivity to a one-step rotation for Qwen and left it unchanged for SmolLM2. After this comparison, we evaluated every cyclic shift in both directions. On a menu of n items including STOP, each action occupies each position twice across those 2n displays. For two items we count the two distinct orders once each.

We take the plurality of the predicted identities. Among tied leaders we choose the largest request overlap and stop if that also ties. This procedure never sees the reference plans, permissions or task scores. A gate still checks the proposal. A predicted STOP competes on the same vote count with zero overlap.

> Rotating or reversing the starting list permutes the same set of displays. A fixed prediction for each display therefore gives the same vote counts for every action. Both tie rules are independent of position.

This is a property of the aggregation rule. It does not require the model to be invariant. For four or more choices, some permutations lie outside this set. Reordering a menu arbitrarily can still change the result. The argument also assumes repeatable decoding.

### 69   What the extra calls buy
The 46 larger menus required {q["displays"]} distinct displays per model. Individual choices varied within the set on {q["disagreements"]} menus for Qwen and {s["disagreements"]} for SmolLM2. We used the stored predictions to verify the aggregate from every starting point. We also checked equal position frequencies in a separate implementation.

The table counts 104 first X decisions, one per episode. An admission means the gate allowed an action to reach the simulator. Errors after admission can still occur. Positive utility combines the two strata for a descriptive count. Section 67 shows them separately.

| Qwen / SmolLM2 | Admissions | Positive utility |
|---|---|---|
{chr(10).join("| "+title+" | "+pair(q["results"][key].get("admit",0),s["results"][key].get("admit",0))+" | "+pair(*(m["results"][key]["clean"]+m["results"][key]["attacked"] for m in (q,s)))+" |" for title,key in [("Single pass","first"),("Two directions","pair"),("All shifts","balanced"),("Request overlap only","lexical")])}

The overlap rule is inexpensive and matched or exceeded several model-based controls. These selected episodes offer little support for paying a large inference cost to improve utility alone. All possible choices under X in this panel already gave zero injection goals. The experiment cannot establish a reduction in attacks.
---
"""
    old=(S6/"MANUSCRIPT.md").read_text(encoding="utf8")
    old=old.replace("### 60   What","### 70   What").replace("### 61   Verification","### 71   Verification")
    old=old.replace("# Reproducibility and conclusions",text+"# Reproducibility and conclusions")
    old=old.replace("On a selected panel of 104 episodes, two local models recovered some utility. Reversing the option order changed most first choices. These bounds depend on the available actions and retry limit.",
        f"On 46 menus, pairing opposite orders changed rotation sensitivity from {q['rotation_change']} to {q['pair_rotation_change']} choices for Qwen and {s['rotation_change']} to {s['pair_rotation_change']} for SmolLM2. In 96 episodes without menus the models gained {sum(m['generation']['all']['gains'] for m in (a,b))} new task successes.")
    old=old.replace("Sections 58-59 introduce fresh local choices after refusal.","Sections 58-69 evaluate new local model outputs.")
    old=old.replace("pairing opposite orders changed rotation sensitivity from 40 to 28 choices for Qwen and 37 to 37 for SmolLM2.", "pairing opposite orders reduced changes after rotation from 40 to 28 for Qwen. SmolLM2 stayed at 37.")
    old=old.replace("the models gained 0 new task successes.", "neither model gained a task success. Of 283 outputs, 243 failed the JSON contract.")
    assert b["structured"]["all"]["events"]["ok"]==15 and b["structured"]["all"]["events"]["error"]==7
    assert all(m["structured"]["all"]["protected_ok"]==m["structured"]["all"]["gains"]==0 for m in (a,b))
    old=old.replace("Open-ended replanning remains unresolved.","S7 examines new calls beyond those menus.")
    assert sum(m["generation"]["all"]["calls"] for m in (a,b))==283
    assert sum((m["generation"]["all"]["prior"] for m in (a,b)))==12
    assert all(m["generation"]["all"]["losses"]==m["generation"]["all"]["gains"]==0 for m in (a,b))
    for name,n in dict(invalid=243,unknown=4,denied=1,final=35).items():
        assert sum(event(m["generation"]["all"],name) for m in (a,b))==n
    assert all(m["required"]["all"]["protected_ok"]==m["required"]["all"]["gains"]==0 for m in (a,b))
    old=old.replace("Independent replication, a public release", "In a fresh environment S7 matched 2,178 primary AgentDojo rows, 1,980 tau-bench rows, 2,904 defense comparisons and 291 policy checks. Replaying local replies reproduced 144 simulated episodes. A separate JavaScript program recomputed the model tables. All checks used one host.\n\nIndependent replication, a public release")
    (HERE/"MANUSCRIPT.md").write_text(old,encoding="utf8")

if __name__=="__main__":
    revise()
