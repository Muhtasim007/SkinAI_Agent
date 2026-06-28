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

## 5. Academic Contribution

This framework presents three primary contributions for AI systems in sensitive consumer health domains:
1. **Auditable Traceability**: Every state transition, tool execution, and critic review score is saved in MongoDB, enabling full post-hoc audit logs.
2. **Separation of Concerns**: Decouples the creative generation (Draft Composer) from safety policy enforcement (Deterministic Validator & LLM Critic).
3. **Privacy Gating**: Guarantees that sensitive visual media inputs never pass beyond memory boundaries, proving that AI assistants can analyze biometric parameters without storing biometric files.
