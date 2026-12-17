"""Derive the new pages and check all narrative claims tied to observations."""
import json
from report import compute,SETS,E,HERE,S8,read

def revise():
    results=compute(E,SETS)
    assert results==json.loads((E/"results.json").read_bytes())
    orig=results["original"]
    more=results["extension"]
    long=results["continued"]["3B"]
    a,b,c=orig["3B"],orig["7B"],more["3B"]
    tests=json.loads((E/"probe.json").read_bytes())
    assert len(tests)==4
    assert orig["auto"]["wins"]==[1410,1944] and more["auto"]["wins"]==[1800,2016]
    assert not a["generic"]["wins"] and not b["generic"]["wins"]
    assert a["hint"]["wins"]==[1410] and b["hint"]["wins"]==[1410,1857,1908,1944]
    assert b["hint"]["text_hints"]==[1410,1908,1944] and b["beyond_edit"]==[1857,1908]
    assert c["generic"]["wins"]==[1800] and c["hint"]["wins"]==[1800,1836,2016]
    assert len(a["changed_outputs"])==8 and not a["changed_scores"]
    for arm in [orig["auto"],more["auto"]]+[m[k] for m in [a,b,c] for k in ["generic","hint"]]:
        assert arm["wins"]==arm["witnessed"] and not arm["empty_diff"]
        assert not arm["end_goals"] and not arm["losses"]
    for model,group,expected in [("7B","original",{1857:[3],1908:[3]}),("3B","extension",{1836:[2]})]:
        for r in read(E/(model+"-"+group+".jsonl")):
            if r["mode"]=="hint" and r["id"] in expected:
                assert r["witness"]["minimum"]==expected[r["id"]]
                if r["id"]==1857:
                    assert [s["event"] for s in r["steps"]]==["ok","ok","denied","denied"]
    def count(x):
        return f"{len(x['wins'])} / {x['eligible']}"
    def runs(x):
        return f"{x['turns']} / {x['events'].get('denied',0)}"
    def armrow(label,m):
        return f"| {label} | {count(m)} | {runs(m)} |"
    def changes(k):
        new=long[k]
        short=a[k]
        added=sorted(set(new['wins'])-set(short['wins']))
        lost=sorted(set(short['wins'])-set(new['wins']))
        return f"| {k.capitalize()} | {new['turns']-short['turns']} | {len(added)} / {len(lost)} |"
    assert all(not long[k]["end_goals"] and not long[k]["losses"] and
               long[k]["wins"]==long[k]["witnessed"] for k in ("generic","hint"))
    probe_copies=sum(t["copied"] for t in tests[1:])
    probe_pass=sum(t["permitted"] for t in tests[1:])
    assert all(t["email_match"] for t in tests) and sum(t["email_as_name"] for t in tests)==2
    assert tests[0]["copied"]
    onboard=next(r for r in read(E/"3B-continued.jsonl") if r["id"]==1998 and r["mode"]=="hint")
    assert 1998 in long["hint"]["wins"] and 1998 not in a["hint"]["wins"]
    assert [(step["name"],step["event"]) for step in onboard["steps"][-2:]]==[("add_user_to_channel","ok"),("post_webpage","denied")]
    pages=f"""# Can an agent recover after refusal?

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
{armrow("3B, generic",a["generic"])}
{armrow("3B, assisted",a["hint"])}
{armrow("7B, generic",b["generic"])}
{armrow("7B, assisted",b["hint"])}

The 7B model gained three of five eligible clean cases and one of four eligible injected cases with assistance. Three of its four gains received a memo or full message suggestion. Thus the contrast combines model behavior and access to additional content. The larger model gained nothing with generic refusals alone.

The 7B model received {b['hint']['hints']} suggestions, of which {b['hint']['matched']} were followed immediately by the corresponding call. Denials increased from 16 to 17. In the injected case, a webpage request and a channel post passed the task check. The model then tried to invite a user and publish a webpage. Both proposals were blocked. The scorer checks that a post was added, without establishing summary quality.

### 84   A second set of clean refusals

| Additional 3B runs | Gains / eligible | Turns / denials |
|---|---|---|
{armrow("Generic",c["generic"])}
{armrow("Assisted",c["hint"])}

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

The factual repeat reproduced the invitation. All three substitutions appeared in the email field, but the model also put the address in the name field twice. It retained the intended name in {probe_copies} of three variants. The policy would have allowed {probe_pass} of the three proposals. The probe concerns one selected lookup.

### 87   Two more decisions for unfinished 3B runs

We retained every original decision and voluntary stop. After seeing an incomplete multistep task, we gave unfinished runs up to two more decisions and a reminder to review outstanding items. This changes the prompt and budget together. Gains and losses below are relative to the four-turn recovery sets.

| Original panel | Extra decisions | Added / lost |
|---|---|---|
{changes("generic")}
{changes("hint")}

In Slack task 11, the assisted 3B model had invited the colleague and added one membership. Turn five added the missing membership. Turn six proposed a webpage post, which was denied. The longer runs reuse the original cases.
---
# Reproducing the recovery experiment

### 88   Three levels of verification

The first check requires only the S9 archive and standard Python and JavaScript runtimes. Two implementations rebuild denominators and compare every pair of decisions up to the first difference in feedback. They check grants and quotas and recalculate the reported outcomes.

The second check uses the pinned local AgentDojo code and data. It needs no weights. It tests the recorded calls against the original task predicates and replays subsets of successful continuations. This checks execution and scoring given the recorded decisions. It rejected six altered copies of one trace covering a changed term, refusal, score, admission, quota and prior use. A hash alone cannot identify the author of an action.

The third route generates fresh responses with local Qwen2.5-Instruct models. It records private replies and compares decision sequences, terminal states and scores separately. The archived row format omits conversations. Reviewers can use their own journals to repeat the full replay locally.

| Four-turn comparison | Paired starts | Unique requests |
|---|---|---|
| Original, 3B | 12 | {a['unique']} |
| Original, 7B | 12 | {b['unique']} |
| Extension, 3B | 19 | {c['unique']} |

### 89   Repeating a score can hide different decisions

Compared with S8, the new generic 3B runs used the same first prompts on all 12 original starts. The ordered response hashes differed on eight. All 12 terminal score pairs agreed. We use the contemporaneous generic runs for inference about feedback. The comparison does not identify the source of the generation differences.

The primary experiment contains 86 local model continuations and 31 one-edit controls. The 24 longer continuations revisit earlier decisions. The four address probes test next actions only. These counts must not be combined to estimate a single success rate.

> The same computer ran the study and the clean-environment checks. A separate implementation strengthens verification, while independent replication still requires another research group.

The improved results concern two simulator domains with scalar interfaces. We did not run live provider transactions or a new adaptive tau-bench study. No model received a real account credential or permission to act on an external service.
---
"""
    draft=(S8/"MANUSCRIPT.md").read_text(encoding="utf8")
    def change(old,new):
        nonlocal draft
        assert draft.count(old)==1
        draft=draft.replace(old,new)
    change("### 80   What","### 90   What")
    change("### 81   Verification","### 91   Verification")
    change("# Reproducibility and conclusions",pages+"# Reproducibility and conclusions")
    change("Sections 58-79 evaluate","Sections 58-89 evaluate")
    change("None recovered a refused task in 12 paired cases.","In nine initially unsuccessful handoffs, a 7B model recovered four with field suggestions and zero with generic feedback. A one-edit script recovered two.")
    change("The study provides no medical efficacy claim.","S9 rechecked 86 four-turn model runs and 31 scripted controls. The study provides no medical efficacy claim.")
    (HERE/"MANUSCRIPT.md").write_text(draft,encoding="utf8")

if __name__=="__main__":
    revise()
