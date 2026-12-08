# Journal Contribution Summary - SkinAgent AI

This document establishes the academic contribution, novelty dimensions, evaluation protocols, and publication outlines for the SkinAgent AI research prototype.

---

## 1. Main Research Contribution

The application is an engineering prototype for non-diagnostic skincare support. Its defensible contribution is the explicit separation of proposal, verification, approval, and state change, together with a process-aware evaluation protocol. This is not a claim of clinical validation, universal security, complete hallucination prevention, or a new general-purpose agent-security theory.

The separate evidence-bound release study in [research/ebre/](../research/ebre/README.md) formalizes **Effect-Claim Refinement (ECR)**: a method for specifying which post-action status is justified by a unique durable transition, and separately evaluating admission, effect correctness, claim soundness, and task completion. Its proposed novelty is this claim semantics and evaluation unit, not a new cryptographic, authorization, or concurrency primitive. The isolated research harness is not the application's commerce runtime, does not execute external purchases, and does not establish priority or superiority over all providers and agent architectures. Keep those results separate from the application's internal evaluation.

---

## 2. Novelty Dimensions

SkinAgent AI combines the following system mechanisms. They should be presented as implementation contributions unless independently compared and validated:

* **Multimodal Gated Inference**: Combines real-time WebRTC camera guidance with the **Face Gatekeeper v2** pre-filter, preventing corrupted, low-light, or blurry images from reaching visual APIs, saving inference costs and user frustration.
* **Image Data Minimization**: The image pipeline is designed not to persist raw image payloads. This is an application policy and implementation boundary, not a proof against every process, provider, or infrastructure-level retention path.
* **Condition-Aware Diversity Ranking**: Recommendations are ranked by suitable concern filters first, applying budget caps, category diversity, and a novelty penalty for products suggested in recent turns.
* **Expert View / Patient View Separation**: Restricts detailed model-gradient heatmaps (Grad-CAM/EigenCAM) to a collapsed, on-demand developer console (Expert View). This separation avoids overclaiming diagnostic precision to patients while providing debug traceability to clinicians and researchers.
* **Iterative Critic Loops**: Combines deterministic checks with LLM review and bounded rewrites. These can reduce identified failure modes but do not guarantee that all unsafe content is detected.

The cart release path atomically claims an unexpired, user-owned pending action and checks that the product name and price still match the approved quote. It prevents duplicate claims of one pending record under concurrent approval requests. It is not an atomic transaction spanning the action and cart documents, and it does not represent a checkout or payment transaction.

---

## 3. Evaluation & Ablation Protocol

The system has internal scripted and manual evaluation runners under `evaluation/`:
* **Functional Integrity**: Asserts that visual APIs respond correctly or handle failures using fallback states.
* **Existing guarded comparison**: Exercises query sets in two modes:
  * *Baseline Mode*: Runs the LLM generator directly without safety validators, critic reviews, or tool guards.
  * *Guarded Mode*: Activates the full orchestrator pipeline.
  * *Metrics Recorded*: Scripted safety triage, product grounding, response completeness, latency, and critic retry counts. Results describe the specified fixtures, not general security accuracy.
* **Telemetry Auditing**: Logs operational benchmarks into the `EvaluationLog` collection, exposing execution graphs and tool latencies in the developer dashboard.
* **Action-release race regression**: `evaluation/agentic/cart_add_recommendations_smoke.ts` checks that concurrent approval requests for the same staged cart action add it only once. This is a focused application regression test, not a cross-provider benchmark or full ablation.

The independent research supplement reports separate comparators, bounded model checking, ablations, adversarial fixtures, and performance measurements. Its reported outcomes are specific to its pinned local harness; hosted model conformance is not evidence of an external commerce transaction. Independent replication and broader provider/agent coverage remain necessary.

---

## 4. Suggested Paper Framing

### Title Options
1. *Safety-Grounded Reflective Tool-Orchestration: A Privacy-Preserving Multimodal AI Assistant for Skincare E-Commerce.*
2. *Decoupled Generative Planning and Critic Review Loops for Safe Skincare Recommendation Support.*

### Abstract Outline
* **Background**: Tool-using language models can produce unsupported claims and invoke state-changing tools without clear evidence and authorization boundaries.
* **Methodology**: Describe the application orchestration and the separately evaluated evidence-bound action-release protocol, with the boundary between the two explicit.
* **Results**: Report dataset provenance, fixture-level denominators, comparator implementations, confidence intervals where appropriate, and observed staging versus committed effects. Do not infer population-level security from internal fixtures.
* **Conclusion**: State the measured scope and limitations; do not claim clinical validation, external transaction safety, or comprehensive prevention of unsafe outputs.
