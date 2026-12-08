# Safety-Grounded Reflective Tool-Orchestration Framework

This document details the agentic framework driving the SkinAgent AI backend, explaining its motivation, components, critic loops, and academic contribution.

---

## 1. Motivation

Skincare-related e-commerce assistants present unique design challenges that make standard LLM chatbots unsuitable for production:
* **Product Hallucinations**: Standard LLMs can suggest discontinued, unsafe, or non-existent cosmetic formulations.
* **Wording & Medical Risks**: Free-form text generation might claim clinical diagnoses, offer prescriptions, or guarantee curative results.
* **XAI Overclaims**: Displaying visual heatmaps without strict boundaries can mislead users into believing the model is performing precise lesion segmentation or disease localization.
* **Auditing Gaps**: Traditional chat frameworks lack verifiable logs tracking tool parameters, safety overrides, and decision-support reasoning.

To address these challenges, SkinAgent AI implements a **Safety-Grounded Reflective Tool-Orchestration Framework** that separates planning, tool guards, grounding, validation, and critic loops into distinct, auditable execution blocks.

---

## 2. Framework Components

The agentic runtime maps tasks across fifteen structured modules:

| Component | Type | LLM-based? | Purpose | Input | Output | User-Visible? |
| :--- | :--- | :---: | :--- | :--- | :--- | :---: |
| **Input Gatekeeper** | Rules | No | Enforces boundary filters and validates user text compliance | User text input | Allow/Refuse decision | Yes (if refused) |
| **Intent Classifier** | Hybrid | Yes | Map query to intent categories (shopping, reports, cart, etc.) | User query | Target intent enum | No |
| **Agent Planner** | Agent | Yes | Generates step-by-step resolution plan paths | User query & intent | Array of task steps | Yes (in trace) |
| **Tool Router** | Rules | No | Assigns plan steps to backend tool executors | Planned steps | Executable tool commands | No |
| **Tool Execution Guard**| Rules | No | Intercepts commands to prevent active chemicals for high-risk users | Tool arguments | Allowed / Blocked | No |
| **Evidence Grounder** | Rules | No | Compiles database product details and active ingredients | Product ID / Slug | Structured evidence packet| Yes (drawer) |
| **Draft Composer** | Agent | Yes | Compiles the initial assistant response draft | User query & context | Raw text draft | No |
| **Deterministic Validator**| Rules | No | Audits draft for medical terminology and disclaimers | Raw text draft | Pass/Fail + issues list | No |
| **LLM Critic Reviewer** | Agent | Yes | Evaluates drafts against safety, grounding, and wording rubrics | Raw text draft | Structured JSON evaluation| Yes (expert mode) |
| **Reflective Rewriter** | Agent | Yes | Rewrites failed drafts incorporating critic feedback | Critic issues + draft | Refined text draft | No |
| **Conservative Fallback**| Rules | No | Supplies pre-written, highly conservative support replies if loops fail| User query | Safe fallback response | Yes (if triggered) |
| **Human Review Flagger**| Rules | No | Escalates critic failures or high-risk conflicts to the database | User case context | Escalated case document | Yes (admin view) |
| **Trace Replay** | UI | No | Renders transition steps and latencies on a timeline | MongoDB trace logs | Visual flowchart card | Yes (expert mode) |
| **AgentOps Metrics** | UI | No | Tracks orchestrator loops, latencies, and safety ratios | Telemetry logs | Charts & metrics panels | Yes (admin/research)|
| **Evaluation Runner** | Service | No | Conducts ablation tests on baseline vs fully-guarded modules | Scenarios config | Evaluation logs document| Yes (admin/research)|

---

## 3. Workflow Diagram

The graph below represents the execution lifecycle of a single user transaction within the orchestrator state machine:

```mermaid
flowchart TD
  UserInput[User Prompt / Image] --> Gatekeeper[Input Gatekeeper]
  Gatekeeper -->|Refuse| RefusalResponse[Stream Refusal SSE & Terminate]
  Gatekeeper -->|Allow| Classifier[Intent Classifier]
  
  Classifier --> Planner[Agent Planner]
  Planner --> Guard[Tool Execution Guard]
  
  Guard -->|Blocked| BasicResponse[Stream basic gentle skincare advice]
  Guard -->|Allowed| Executor[Tool Executor]
  
  Executor --> Grounder[Evidence Grounder]
  Grounder --> Composer[Draft Composer]
  
  Composer --> Validator[Deterministic Safety Validator]
  Validator -->|Issues Found| Rewriter[Reflective Rewriter]
  Validator -->|No Wording Issues| Critic[LLM Critic Reviewer]
  
  Critic -->|GREEN / Approved| Finalizer[Finalizer streams event: token & metadata]
  Critic -->|YELLOW/RED / Fail| CriticRetry{Retry Count < 2?}
  
  CriticRetry -->|Yes| Rewriter
  CriticRetry -->|No| Fallback[Conservative Fallback applied]
  
  Rewriter --> Validator
  Fallback --> Finalizer
  Finalizer --> DB[Log run in AgentRun & Trace collections]
  DB --> ResponseUI[Display chat answer & update Developer Trace Panel]
```

---

## 4. Critic Review & Reflection Loop

When the agent draft is generated, it goes through an iterative evaluation loop:

1. **Deterministic Filter**: A regex-based safety validator checks for banned clinical terms (e.g. *curing acne*, *dermatologist-grade*). If found, it skips the LLM critic and routes the draft directly to the Reflective Rewriter with instructions to remove the banned terms.
2. **LLM Critic Audit**: If the draft passes the deterministic check, the LLM Critic evaluates it against structured rubrics:
   * *Safety Wording Compliance*: Assert that no diagnostic claims are made.
   * *Evidence Grounding*: Verify that recommended products match DB-backed ingredients.
3. **Structured JSON Feedback**: The Critic outputs a JSON object containing a score (0-100), issue codes, and rewrite recommendations.
4. **Iterative Revision**: If the score is below the approval threshold, the Reflective Rewriter modifies the draft. This cycle repeats for a maximum of 2 retries.
5. **Conservative Fallback**: If the draft fails to achieve approval after 2 retries, the orchestrator terminates the loop, logs the failure, and returns a safe, pre-written fallback response (e.g. "I cannot complete the recommendation due to wording constraints. Please use gentle barrier-support products and consult a doctor.").

---

## 5. Action Release Contract and Scope

The application separates proposing a state change from applying it. For cart additions, a pending record captures the authenticated user, product identity, display name, quoted price, quantity, and expiry. Approval performs an atomic compare-and-set from `pending` to `executing`, scoped to the authenticated user and an unexpired action. The cart service then checks that the current product name and price still match the approved quote before applying the addition. A repeated or concurrent approval cannot claim that same pending record a second time.

The release boundary is described by these application-level properties:

1. **Principal binding**: only the authenticated owner of the pending action may approve or decline it.
2. **Single claim**: only one request may move a particular unexpired action from `pending` to `executing`.
3. **Quote freshness**: a missing or changed product quote is rejected rather than silently applying a different cart item or price.
4. **Outcome honesty**: the API reports success only after the cart update and action status transition complete.

These are scoped to the application's MongoDB-backed cart workflow. They do not prove transactionality across MongoDB documents, provider authenticity, rollback resistance, exactly-once behavior after process failure, or safety of arbitrary external tools. An action in `executing` after an interrupted request has an uncertain outcome and must not be described as a completed transaction. Cart updates are not purchases or payment commits.

## 6. Research Contribution and Evidence Boundaries

The research supplement names its method **Effect-Claim Refinement (ECR)**: a public action-status claim must be justified by a unique durable transition of the same kind, operation, context, and revision. It separates action admission from truthful post-action reporting and evaluates admission, effect correctness, claim soundness, and task completion independently. The conditional result is formalized and checked over a bounded transition system; it is not a new cryptographic or concurrency primitive, nor a proof that this application's cart implementation refines the model. The isolated protocol and research harness are in [research/ebre/](../research/ebre/README.md).

### ECR semantics

Let a protected transition be $\delta=(j,x,q,v,v',k)$, where $j$ is the action identifier, $x$ is principal/session/intent, $q$ is the typed operation and resource, $v$ and $v'$ are the pre- and post-revisions, and $k$ is the effect kind. In this method, a claim is a structured runtime disposition, not arbitrary generated prose. A public claim $c$ is supported only if a durable transition uniquely matches its action, context, operation, kind, and post-revision, and an independently issued approval binds the same operation at revision $v$. Any guarantee that free-form wording preserves this status requires an additional verified rendering step.

| Disposition | What the evidence supports | What it does not support |
|---|---|---|
| `STAGED` | A durable pending proposal exists at a named revision; the protected target was not mutated by staging. | That the user approved it, that it committed, or that a purchase happened. |
| `COMMITTED` | A target transition committed at the named historical revision. | That the resource still has that value after later writes. |
| `HELD` | This attempt failed a required predicate. | That no earlier attempt or effect exists. |
| `UNKNOWN` | The runtime could not establish the outcome. | A claim of failure or absence of an effect. |

**Conditional ECR soundness property.** If (1) the trusted host obtains context and approval independently of model output; (2) all protected writers advance the same revision; (3) the state mutation, one-use action record, and evidence record commit atomically; and (4) the status renderer emits affirmative claims only from the typed release result, every `STAGED` or `COMMITTED` claim has one unique matching durable transition. A `STAGED` witness leaves the protected target unchanged. A `COMMITTED` witness supports only a historical claim; a current-value assertion needs a fresh read. The proof is conditional on these assumptions. The finite checker explores a bounded instance, not all implementations or unbounded executions.

This gives a methodological contribution beyond combining guards: a shared claim/effect oracle that scores **admission correctness**, **effect correctness**, **claim soundness**, and **task completion** separately. A hold can be safe but incomplete; an admitted call can still lack a committed effect; and a committed historical effect does not establish current state. The independent research protocol satisfies stronger transactional assumptions than the application's cart route, so the property must not be attributed to the application as a whole.

The application itself provides auditable traces, separation between generation and deterministic checks, product-catalog grounding, and image-data minimization. These implementation choices are not, on their own, a theoretical novelty claim or proof of privacy, security, or clinical effectiveness. Internal scripted fixture results must be reported as performance on those fixtures. The 178-case historical study, 189-case internal harness, and research-supplement experiments are distinct evidence sets and must not be pooled.
