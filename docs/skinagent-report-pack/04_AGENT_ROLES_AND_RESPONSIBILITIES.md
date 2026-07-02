# Agent Roles and Responsibilities

## Honest Agent Count

The system uses one primary LLM-backed assistant/orchestrator supported by multiple deterministic specialist agents, tool agents, verification guards, retrieval agents, and evaluation agents.

SkinAgent AI can be described as a process-aware agentic system with one primary LLM-backed orchestrator and approximately 18-20 supporting specialist modules/agents. These supporting agents are not all independent LLM agents; many are deterministic verifiers, tool wrappers, retrieval modules, and evaluation engines.

## Agent Taxonomy

LLM-backed agent:

- 1 primary LLM-backed assistant/orchestrator.

Supporting agentic modules:

- Visual/tool agents.
- Product/report/cart agents.
- Deterministic safety and evidence guards.
- Retrieval/RAG agents.
- Trace replay and evaluation agents.

## Agent Role Table

| Agent/Module | Type | LLM-backed? | Main responsibility | Patient-visible? | Expert/Admin visible? | Key files |
| :--- | :--- | :---: | :--- | :---: | :---: | :--- |
| Main SkinAgent Orchestrator | LLM-backed orchestrator | Yes | Intent routing, tool planning, final response coordination | Yes, final response | Yes | `apps/backend/src/services/agent-orchestrator.ts` |
| Plan-Execute-Reflect Controller | Agentic controller | Optional/partial | Planning, execution loop, reflection and critic coordination | No | Yes | `apps/backend/src/services/agents/plan-execute-reflect-controller.ts` |
| Intent Routing Agent | Deterministic/LLM-assisted router | Partial | Classifies image, product, cart, report, privacy, greeting, and search intents | Indirect | Yes | `apps/backend/src/services/agent-intent-classifier.ts`, `agent-plan-builder.ts` |
| Visual Analysis Agent | Tool/API agent | No | Skin type, skin condition, acne severity, visual metadata routing | Yes, summarized | Yes | `skin-apis.ts`, `visual-pipeline-router.ts` |
| Image Quality and Face Gatekeeper | Deterministic visual guard | No | PASS/WARNING/FAIL, low light, resolution, OOD/face validity | Yes | Yes | client camera/image quality components, quality services |
| Safety Triage Agent | Deterministic safety guard | No | High-risk wording, escalation, no diagnosis/prescription boundary | Yes | Yes | `safety-triage.ts` |
| Product Recommendation Agent | Database-grounded recommendation agent | Partial | Recommends safe products from catalog | Yes | Yes | `product-ranking.ts`, `product-validation.ts` |
| Product Compare Agent | Database-grounded product agent | Optional for wording | Compares explicit or latest recommended products | Yes | Yes | `services/products/product-compare-service.ts` |
| Review Summary Agent | Product evidence agent | Optional | Summarizes real reviews if available; otherwise catalog fallback; no fake reviews | Yes | Yes | `product-review-summary-service.ts` |
| Cart Approval Agent | Action-confirmation agent | No | Pending approve/decline workflow before cart update | Yes | Yes | `pending-agent-action-service.ts`, `agent-actions.ts` |
| Report Generation Agent | Report generation tool agent | Partial if narrative generated | Standard, uncertain, high-risk, and image-quality reports; report ID and PDF | Yes | Yes | `report-service.ts`, `pdf-report-service.ts` |
| Ingredient Notes Agent | Evidence/RAG-backed support agent | Optional for wording | Ingredient notes and local guideline citation support | Yes | Yes | `ingredient-notes-service.ts` |
| Evidence Completeness Guard | Deterministic verifier | No | Response-mode-specific evidence checks | No | Yes | `evidence-completeness-guard.ts` |
| Cross-Modal Disagreement Detector | Deterministic disagreement guard | No | Detects mismatch between user text and visual result | Indirect | Yes | `cross-modal-disagreement.ts` |
| Deterministic Critic Gates | Rule-based critic/verifier | No | Blocks unsafe wording, overclaims, diagnosis/prescription language | Indirect | Yes | `deterministic-critic-gates.ts` |
| Tool-Use Verifier | Deterministic tool guard | No | Validates tool schema and blocks forbidden tools/private data leakage | No | Yes | `tool-use-verifier.ts` |
| Guideline RAG Verifier | Local retrieval verifier | No or optional | Matches claims against local guideline corpus | Indirect | Yes | `guideline-verifier.ts` |
| Similar-Case Retriever | Retrieval scaffold | No | De-identified similarity retrieval scaffold | No | Yes | `similar-case-retriever.ts` |
| Trace Replay Engine | Reproducibility/evaluation agent | No | Replays tool/plan traces and checks concordance | No | Yes | `trace-replay.ts` |
| Agentic Eval Harness | Offline evaluation engine | No | Scripted cases, tool selection, privacy/safety metrics | No | Yes | `evaluation/agentic/run_agentic_eval.ts` |
| HealthBench-Style Rubric Scorer | Offline rubric evaluator | No/optional | Multi-turn quality scoring | No | Yes | `evaluation/agentic/run_rubric_eval.ts` |

## Process Diagram

```text
User request
   |
   v
Main LLM Orchestrator
   |
   v
Intent Router
   |
   v
Plan-Execute-Reflect Controller
   |
   v
Tool Agents / Product Agents / Report Agents
   |
   v
Safety + Privacy + Evidence Guards
   |
   v
Patient Response + Expert Metadata
   |
   v
Trace Replay / Evaluation
```

## Explanation

Not every module is an LLM agent. The LLM is mainly used for natural language reasoning, response coordination, and optional wording. Deterministic agents enforce reliability, safety, and privacy. Tool agents connect to APIs and database services. Retrieval modules support local guideline and similar-case scaffolds. Evaluation agents run offline scripted benchmarks and trace replay for process-level reliability testing.
